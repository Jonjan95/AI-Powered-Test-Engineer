package com.jonathanjansson.aipoweredtestengineer.playwright;

import java.util.UUID;

public class TestCasesRequiredException extends RuntimeException {

    public TestCasesRequiredException(UUID userStoryId) {
        super("Generate test cases before generating a Playwright test for user story: " + userStoryId);
    }
}
