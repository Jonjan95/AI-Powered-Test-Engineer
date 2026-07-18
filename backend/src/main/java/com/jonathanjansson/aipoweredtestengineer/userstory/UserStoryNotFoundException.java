package com.jonathanjansson.aipoweredtestengineer.userstory;

import java.util.UUID;

public class UserStoryNotFoundException extends RuntimeException {

    public UserStoryNotFoundException(UUID id) {
        super("User story not found: " + id);
    }
}
