package com.rubensjr.portfolio.config;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Base64;

/**
 * Protege /actuator, exceto health, quando ACTUATOR_USERNAME e
 * ACTUATOR_PASSWORD estão definidos. O Grafana Cloud Metrics Endpoint
 * exige que a URL pública recuse request sem autenticação.
 */
@Component
@Order(Ordered.HIGHEST_PRECEDENCE + 1)
public class ActuatorAuthFilter extends OncePerRequestFilter {

    private final String username;
    private final String password;

    public ActuatorAuthFilter(
            @Value("${app.actuator.username:}") String username,
            @Value("${app.actuator.password:}") String password
    ) {
        this.username = username;
        this.password = password;
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        String path = request.getRequestURI();
        if (!path.startsWith("/actuator")) {
            return true;
        }
        if (path.equals("/actuator/health") || path.startsWith("/actuator/health/")) {
            return true;
        }
        return username.isBlank() || password.isBlank();
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {
        if (!isAuthorized(request.getHeader("Authorization"))) {
            response.setHeader("WWW-Authenticate", "Basic realm=\"actuator\"");
            response.sendError(HttpServletResponse.SC_UNAUTHORIZED);
            return;
        }
        filterChain.doFilter(request, response);
    }

    private boolean isAuthorized(String header) {
        if (header == null || !header.startsWith("Basic ")) {
            return false;
        }
        try {
            String decoded = new String(Base64.getDecoder().decode(header.substring(6)), StandardCharsets.UTF_8);
            int separator = decoded.indexOf(':');
            if (separator < 0) {
                return false;
            }
            String providedUser = decoded.substring(0, separator);
            String providedPassword = decoded.substring(separator + 1);
            return MessageDigest.isEqual(providedUser.getBytes(StandardCharsets.UTF_8), username.getBytes(StandardCharsets.UTF_8))
                    && MessageDigest.isEqual(providedPassword.getBytes(StandardCharsets.UTF_8), password.getBytes(StandardCharsets.UTF_8));
        } catch (IllegalArgumentException ex) {
            return false;
        }
    }
}
