package poultry_sales.api.dto;

import poultry_sales.api.model.enums.Role;

public record LoginResponseDTO(Long id,
                               String name,
                               String email,
                               Role role,
                               String token
) {}