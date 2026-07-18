package com.jonathanjansson.aipoweredtestengineer.playwright;

import java.util.UUID;

public class PlaywrightTestNotFoundException extends RuntimeException {

    public PlaywrightTestNotFoundException(UUID id) {
        super("Playwright test not found: " + id);
    }
}
