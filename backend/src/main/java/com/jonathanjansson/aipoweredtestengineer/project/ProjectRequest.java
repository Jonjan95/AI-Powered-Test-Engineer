package com.jonathanjansson.aipoweredtestengineer.project;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ProjectRequest(
        @NotBlank(message = "Project name is required")
        @Size(max = 255, message = "Project name must be 255 characters or fewer")
        String name,
        String description
) {
}
