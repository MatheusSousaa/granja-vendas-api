package poultry_sales.api.services;

import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import poultry_sales.api.dto.LoginRequestDTO;
import poultry_sales.api.dto.LoginResponseDTO;
import poultry_sales.api.model.User;
import poultry_sales.api.repositories.UserRepository;
import poultry_sales.api.security.JwtService;
import poultry_sales.api.services.exceptions.BusinessRuleException;

import java.util.Optional;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public Optional<User> findByEmail(String email) {
        return userRepository.findByEmail(email);
    }

    public LoginResponseDTO authenticate(LoginRequestDTO request) {
        User user = userRepository.findByEmail(request.email())
                .orElseThrow(() -> new BusinessRuleException("E-mail ou senha inválidos"));
        if (!passwordEncoder.matches(request.password(), user.getPassword())) {
            throw new BusinessRuleException("E-mail ou senha inválidos");
        }
        return new LoginResponseDTO(
                user.getId(),
                user.getEmail(),
                user.getRole(),
                jwtService.generateToken(user)
        );
    }
}
