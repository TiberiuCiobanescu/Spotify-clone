package com.example.musicapp.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.List;

@Component
public class JwtFilter extends OncePerRequestFilter {

    private final JwtService jwtService;

    public JwtFilter(JwtService jwtService) {
        this.jwtService = jwtService;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        String token = readToken(request);
        if (token != null) {
            try {
                String username = jwtService.extractUsername(token);
                if (username != null) {
                    UsernamePasswordAuthenticationToken auth =
                            new UsernamePasswordAuthenticationToken(username, null, List.of());
                    SecurityContextHolder.getContext().setAuthentication(auth);
                }
            } catch (RuntimeException e) {
                // token invalid sau expirat: cererea merge mai departe ca neautentificată
            }
        }
        chain.doFilter(request, response);
    }

    // De obicei tokenul vine în antetul Authorization.
    // <audio> și <img> nu pot trimite antete, așa că pentru melodie și copertă
    // acceptăm tokenul și în adresă: /api/tracks/5/stream?token=...
    private static String readToken(HttpServletRequest request) {
        String header = request.getHeader("Authorization");
        if (header != null && header.startsWith("Bearer ")) {
            return header.substring(7);
        }
        String path = request.getRequestURI();
        if ("GET".equals(request.getMethod()) && (path.endsWith("/stream") || path.endsWith("/cover"))) {
            String fromUrl = request.getParameter("token");
            if (fromUrl != null && !fromUrl.isBlank()) return fromUrl;
        }
        return null;
    }
}