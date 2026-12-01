package com.trofinder.security;

import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

import com.trofinder.entity.User;
import com.trofinder.enums.UserStatus;
import com.trofinder.repository.UserRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class CustomUserDetailsService implements UserDetailsService {

    private final UserRepository userRepository;

    @Override
    public UserDetails loadUserByUsername(String login)
            throws UsernameNotFoundException {

        User user = userRepository.findByLoginWithRole(login)
                .orElseThrow(() ->
                        new UsernameNotFoundException("User không tồn tại"));

        boolean isBlocked = user.getStatus() == UserStatus.BLOCKED;
        boolean isDeleted = Boolean.TRUE.equals(user.getDeleted());

        return org.springframework.security.core.userdetails.User
                .withUsername(user.getUsername())
                .password(user.getPassword())
                .authorities("ROLE_" + user.getRole().getName(), user.getRole().getName())
                .accountLocked(isBlocked)
                .disabled(isDeleted)
                .build();
    }

}