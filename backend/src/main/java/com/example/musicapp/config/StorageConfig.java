package com.example.musicapp.config;

import com.example.musicapp.storage.FileStorage;
import com.example.musicapp.storage.LocalFileStorage;
import com.example.musicapp.storage.S3FileStorage;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

// Alege unde se salvează fișierele: STORAGE_TYPE=local (implicit) sau STORAGE_TYPE=s3
@Configuration
public class StorageConfig {

    @Bean
    public FileStorage fileStorage(
            @Value("${app.storage.type:local}") String type,
            @Value("${app.storage.local-dir:uploads}") String localDir,
            @Value("${app.storage.s3.endpoint:}") String endpoint,
            @Value("${app.storage.s3.region:auto}") String region,
            @Value("${app.storage.s3.bucket:}") String bucket,
            @Value("${app.storage.s3.access-key:}") String accessKey,
            @Value("${app.storage.s3.secret-key:}") String secretKey) {

        if ("s3".equalsIgnoreCase(type.trim())) {
            if (endpoint.isBlank() || bucket.isBlank() || accessKey.isBlank() || secretKey.isBlank()) {
                throw new IllegalStateException(
                        "STORAGE_TYPE=s3, dar lipsește S3_ENDPOINT, S3_BUCKET, S3_ACCESS_KEY sau S3_SECRET_KEY");
            }
            System.out.println("Fișierele se salvează în bucketul S3/R2: " + bucket);
            return new S3FileStorage(endpoint.trim(), region.trim(), bucket.trim(), accessKey.trim(), secretKey.trim());
        }

        System.out.println("Fișierele se salvează local, în folderul: " + localDir);
        return new LocalFileStorage(localDir);
    }
}