package com.example.musicapp.storage;

import org.springframework.core.io.InputStreamResource;
import org.springframework.core.io.Resource;
import software.amazon.awssdk.auth.credentials.AwsBasicCredentials;
import software.amazon.awssdk.auth.credentials.StaticCredentialsProvider;
import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.S3Configuration;
import software.amazon.awssdk.services.s3.model.NoSuchKeyException;
import software.amazon.awssdk.services.s3.model.PutObjectRequest;
import software.amazon.awssdk.services.s3.model.S3Exception;
import software.amazon.awssdk.services.s3.presigner.S3Presigner;
import software.amazon.awssdk.services.s3.presigner.model.GetObjectPresignRequest;

import java.net.URI;
import java.nio.file.Path;
import java.time.Duration;

// Fișierele stau în Cloudflare R2 (sau orice serviciu compatibil S3)
public class S3FileStorage implements FileStorage {

    // Cât timp e valabil linkul trimis browserului
    private static final Duration LINK_VALID = Duration.ofHours(1);

    private final S3Client client;
    private final S3Presigner presigner;
    private final String bucket;

    public S3FileStorage(String endpoint, String region, String bucket, String accessKey, String secretKey) {
        var credentials = StaticCredentialsProvider.create(AwsBasicCredentials.create(accessKey, secretKey));
        var s3Config = S3Configuration.builder()
                .pathStyleAccessEnabled(true)
                .chunkedEncodingEnabled(false)
                .build();
        URI uri = URI.create(endpoint);
        Region reg = Region.of(region);

        this.client = S3Client.builder()
                .endpointOverride(uri)
                .region(reg)
                .credentialsProvider(credentials)
                .serviceConfiguration(s3Config)
                .build();

        this.presigner = S3Presigner.builder()
                .endpointOverride(uri)
                .region(reg)
                .credentialsProvider(credentials)
                .serviceConfiguration(s3Config)
                .build();

        this.bucket = bucket;
    }

    private PutObjectRequest put(String key, String contentType) {
        return PutObjectRequest.builder()
                .bucket(bucket)
                .key(key)
                .contentType(contentType)
                .build();
    }

    @Override
    public void save(String key, Path source, String contentType) {
        client.putObject(put(key, contentType), RequestBody.fromFile(source));
    }

    @Override
    public void save(String key, byte[] data, String contentType) {
        client.putObject(put(key, contentType), RequestBody.fromBytes(data));
    }

    @Override
    public Resource load(String key) {
        try {
            return new InputStreamResource(client.getObject(b -> b.bucket(bucket).key(key)));
        } catch (NoSuchKeyException e) {
            return null;
        }
    }

    @Override
    public String directUrl(String key) {
        GetObjectPresignRequest request = GetObjectPresignRequest.builder()
                .signatureDuration(LINK_VALID)
                .getObjectRequest(b -> b.bucket(bucket).key(key))
                .build();
        return presigner.presignGetObject(request).url().toString();
    }

    @Override
    public void delete(String key) {
        try {
            client.deleteObject(b -> b.bucket(bucket).key(key));
        } catch (S3Exception e) {
            e.printStackTrace();
        }
    }
}