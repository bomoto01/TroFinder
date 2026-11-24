package com.trofinder.config;

import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import com.trofinder.entity.Role;
import com.trofinder.entity.User;
import com.trofinder.enums.Provider;
import com.trofinder.enums.UserStatus;
import com.trofinder.repository.RoleRepository;
import com.trofinder.repository.UserRepository;

import lombok.RequiredArgsConstructor;

@Component
@RequiredArgsConstructor
public class DataInitializer implements CommandLineRunner {

    private final RoleRepository roleRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Override
    public void run(String... args) {

        createRole("ADMIN", "Quản trị viên");

        createRole("LANDLORD", "Chủ trọ");

        createRole("TENANT", "Người thuê");

        createOrUpdateAdmin();

    }

    private void createRole(String name, String description) {

        if (roleRepository.findByName(name).isEmpty()) {

            Role role = new Role();

            role.setName(name);

            role.setDescription(description);

            roleRepository.save(role);

            System.out.println("Đã tạo Role: " + name);

        }

    }

    private void createOrUpdateAdmin() {
        Role adminRole = roleRepository.findByName("ADMIN").orElse(null);
        if (adminRole == null) return;

        User adminUser = userRepository.findByUsername("admin").orElse(null);
        if (adminUser == null) {
            adminUser = User.builder()
                    .username("admin")
                    .password(passwordEncoder.encode("adminvip123"))
                    .fullName("Quản trị viên hệ thống")
                    .email("admin@trofinder.vn")
                    .phone("0999999999")
                    .role(adminRole)
                    .status(UserStatus.ACTIVE)
                    .provider(Provider.LOCAL)
                    .emailVerified(true)
                    .phoneVerified(true)
                    .reputationScore(100)
                    .averageRating(5.0)
                    .deleted(false)
                    .build();
            userRepository.save(adminUser);
            System.out.println("Đã tạo tài khoản Admin: admin / adminvip123");
        } else {
            adminUser.setPassword(passwordEncoder.encode("adminvip123"));
            adminUser.setRole(adminRole);
            adminUser.setStatus(UserStatus.ACTIVE);
            adminUser.setDeleted(false);
            userRepository.save(adminUser);
            System.out.println("Đã cập nhật mật khẩu tài khoản Admin: admin / adminvip123");
        }
    }

}