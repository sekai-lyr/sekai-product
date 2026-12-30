package com.sekai.dataobject.config;

import com.sekai.dataobject.security.SekaiPasswordEncoder;
import com.sekai.dataobject.security.SekaiUserDetailsPasswordService;
import com.sekai.dataobject.security.SekaiUserDetailsService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.authentication.AuthenticationProvider;
import org.springframework.security.authentication.dao.DaoAuthenticationProvider;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;

import java.util.UUID;

@Configuration
@EnableWebSecurity
public class SecurityConfig {

    @Value("${sekai.security.remember-me-key:}")
    private String rememberMeKey;

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new SekaiPasswordEncoder();
    }

    @Bean
    public AuthenticationProvider authenticationProvider(SekaiUserDetailsService userDetailsService,
                                                         PasswordEncoder passwordEncoder,
                                                         SekaiUserDetailsPasswordService passwordService) {
        DaoAuthenticationProvider provider = new DaoAuthenticationProvider(userDetailsService);
        provider.setPasswordEncoder(passwordEncoder);
        provider.setUserDetailsPasswordService(passwordService);
        return provider;
    }

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers(
                                "/login", "/register", "/user/login", "/user/register",
                                "/css/**", "/js/**", "/images/**", "/uploads/**",
                                "/favicon.ico", "/error").permitAll()
                        .anyRequest().authenticated())
                .formLogin(form -> form
                        .loginPage("/login")
                        .loginProcessingUrl("/user/login")
                        .usernameParameter("userName")
                        .passwordParameter("password")
                        .defaultSuccessUrl("/home", true)
                        .failureUrl("/login?error")
                        .permitAll())
                .logout(logout -> logout
                        .logoutUrl("/logout")
                        .logoutSuccessUrl("/login?logout")
                        .invalidateHttpSession(true)
                        .clearAuthentication(true)
                        .deleteCookies("JSESSIONID_M1")
                        .permitAll())
                .rememberMe(remember -> remember
                        .rememberMeParameter("rememberMe")
                        .key(rememberMeKey == null || rememberMeKey.isBlank()
                                ? UUID.randomUUID().toString()
                                : rememberMeKey)
                        .tokenValiditySeconds(14 * 24 * 60 * 60))
                .csrf(Customizer.withDefaults());
        return http.build();
    }
}
