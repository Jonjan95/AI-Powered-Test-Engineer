package com.jonathanjansson.aipoweredtestengineer.ai;

import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class MockAiClientTest {

    private final MockAiClient client = new MockAiClient();

    @Test
    void generatesRealisticTestCasesBasedOnSelectedUserStory() {
        GeneratedTestCaseBatch result = client.generateTestCases(new AiUserStory(
                "Customer signs in",
                "As a customer, I want to sign in to my account.",
                "Valid credentials open the account dashboard."
        ));

        assertEquals(3, result.testCases().size());
        assertTrue(result.testCases().stream().allMatch(testCase -> testCase.title().contains("Customer signs in")));
        assertTrue(result.testCases().getFirst().expectedResult().contains("account dashboard"));
    }

    @Test
    void generatesPlaywrightTypeScriptBasedOnStoryAndStoredTestCases() {
        GeneratedPlaywrightTest result = client.generatePlaywrightTest(new AiPlaywrightRequest(
                new AiUserStory("Customer signs in", "Sign-in flow", "Dashboard opens"),
                List.of(new AiTestCase(
                        "Successful customer sign-in",
                        "A registered customer exists",
                        "Enter valid credentials and submit",
                        "The dashboard opens",
                        "FUNCTIONAL"
                ))
        ));

        assertEquals("customer-signs-in.spec.ts", result.fileName());
        assertTrue(result.scriptContent().contains("import { test, expect } from '@playwright/test';"));
        assertTrue(result.scriptContent().contains("Customer signs in"));
        assertTrue(result.scriptContent().contains("Successful customer sign-in"));
        assertTrue(result.scriptContent().contains("Enter valid credentials and submit"));
    }
}
