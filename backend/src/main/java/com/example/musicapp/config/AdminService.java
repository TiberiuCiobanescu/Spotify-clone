package com.example.musicapp.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Component;

import java.util.Arrays;
import java.util.Set;
import java.util.stream.Collectors;

// Cine e administrator: lista vine din application.properties (app.admin.usernames), separată prin virgulă
@Component
public class AdminService {

    private final Set<String> admins;

    public AdminService(@Value("${app.admin.usernames:}") String usernames) {
        this.admins = Arrays.stream(usernames.split(","))
                .map(String::trim)
                .filter(s -> !s.isEmpty())
                .collect(Collectors.toSet());
    }

    public boolean isAdmin(Authentication auth) {
        return auth != null && admins.contains(auth.getName());
    }
}