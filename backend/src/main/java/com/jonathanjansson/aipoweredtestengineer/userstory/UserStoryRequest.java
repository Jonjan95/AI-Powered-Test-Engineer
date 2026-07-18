package com.jonathanjansson.aipoweredtestengineer.userstory;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record UserStoryRequest(
        @NotBlank(message = "User story title is required")
        @Size(max = 255, message = "User story title must be 255 characters or fewer")
        String title,
        @NotBlank(message = "User story description is required") String description,
        String acceptanceCriteria
) {
}
