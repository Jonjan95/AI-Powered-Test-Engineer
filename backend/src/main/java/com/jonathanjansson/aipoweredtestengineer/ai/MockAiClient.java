package com.jonathanjansson.aipoweredtestengineer.ai;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

import java.text.Normalizer;
import java.util.List;
import java.util.Locale;

@Component
@ConditionalOnProperty(name = "ai.provider", havingValue = "mock", matchIfMissing = true)
public class MockAiClient implements AiClient {

    @Override
    public GeneratedTestCaseBatch generateTestCases(AiUserStory userStory) {
        String feature = valueOrFallback(userStory.title(), "Selected user story");
        String criteria = valueOrFallback(
                userStory.acceptanceCriteria(),
                "the behavior described by the user story is completed"
        );

        return new GeneratedTestCaseBatch(List.of(
                new GeneratedTestCase(
                        feature + " - successful flow",
                        "The application is available and the user can access the feature.",
                        "1. Open the feature.\n2. Provide valid input.\n3. Complete the primary action.",
                        "The action succeeds and " + sentenceFragment(criteria) + ".",
                        "FUNCTIONAL"
                ),
                new GeneratedTestCase(
                        feature + " - invalid input is rejected",
                        "The application is available and the user can access the feature.",
                        "1. Open the feature.\n2. Provide missing or invalid required input.\n3. Attempt the primary action.",
                        "The action is not completed and a clear validation message is displayed.",
                        "NEGATIVE"
                ),
                new GeneratedTestCase(
                        feature + " - repeated submission remains safe",
                        "A valid request for the feature has been prepared.",
                        "1. Submit the valid request.\n2. Immediately submit the same request again.\n3. Review the resulting state.",
                        "The application remains consistent and does not create unintended duplicate results.",
                        "EDGE_CASE"
                )
        ));
    }

    @Override
    public GeneratedPlaywrightTest generatePlaywrightTest(AiPlaywrightRequest request) {
        String title = valueOrFallback(request.userStory().title(), "Selected user story");
        StringBuilder tests = new StringBuilder();

        for (AiTestCase testCase : request.testCases()) {
            tests.append("""

                      test('%s', async ({ page }) => {
                        // Mock-provider scenario based on the stored steps: %s
                        await page.goto('/');
                        await expect(page.getByRole('heading', { name: '%s' })).toBeVisible();
                      });
                    """.formatted(
                    escapeTypeScript(valueOrFallback(testCase.title(), title + " scenario")),
                    escapeComment(valueOrFallback(testCase.testSteps(), "Open the selected feature")),
                    escapeTypeScript(title)
            ));
        }

        String script = """
                import { test, expect } from '@playwright/test';

                test.describe('%s', () => {%s
                });
                """.formatted(escapeTypeScript(title), tests);

        return new GeneratedPlaywrightTest(slug(title) + ".spec.ts", script);
    }

    private static String valueOrFallback(String value, String fallback) {
        return value == null || value.isBlank() ? fallback : value.trim();
    }

    private static String sentenceFragment(String value) {
        String trimmed = value.trim();
        return trimmed.endsWith(".") ? trimmed.substring(0, trimmed.length() - 1) : trimmed;
    }

    private static String escapeTypeScript(String value) {
        return value.replace("\\", "\\\\").replace("'", "\\'").replace("\r", " ").replace("\n", " ");
    }

    private static String escapeComment(String value) {
        return value.replace("\r", " ").replace("\n", " ").replace("*/", "* /");
    }

    private static String slug(String value) {
        String slug = Normalizer.normalize(value, Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "")
                .toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z0-9]+", "-")
                .replaceAll("(^-|-$)", "");
        return slug.isBlank() ? "generated-user-story" : slug;
    }
}
