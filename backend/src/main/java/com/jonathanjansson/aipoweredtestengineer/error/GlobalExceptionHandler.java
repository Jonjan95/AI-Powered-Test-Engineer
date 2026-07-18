package com.jonathanjansson.aipoweredtestengineer.error;

import com.jonathanjansson.aipoweredtestengineer.ai.AiConfigurationException;
import com.jonathanjansson.aipoweredtestengineer.ai.AiGenerationException;
import com.jonathanjansson.aipoweredtestengineer.playwright.PlaywrightTestNotFoundException;
import com.jonathanjansson.aipoweredtestengineer.playwright.TestCasesRequiredException;
import com.jonathanjansson.aipoweredtestengineer.project.ProjectNotFoundException;
import com.jonathanjansson.aipoweredtestengineer.userstory.UserStoryNotFoundException;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import java.time.OffsetDateTime;
import java.util.LinkedHashMap;
import java.util.Map;

@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ApiErrorResponse> handleValidation(
            MethodArgumentNotValidException exception,
            HttpServletRequest request
    ) {
        Map<String, String> fieldErrors = new LinkedHashMap<>();
        for (FieldError fieldError : exception.getBindingResult().getFieldErrors()) {
            fieldErrors.putIfAbsent(fieldError.getField(), fieldError.getDefaultMessage());
        }
        return response(
                HttpStatus.BAD_REQUEST,
                "VALIDATION_FAILED",
                "Request validation failed",
                request,
                fieldErrors
        );
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<ApiErrorResponse> handleMalformedRequest(HttpServletRequest request) {
        return response(
                HttpStatus.BAD_REQUEST,
                "MALFORMED_REQUEST",
                "Request body is missing or contains invalid JSON",
                request
        );
    }

    @ExceptionHandler({
            ProjectNotFoundException.class,
            UserStoryNotFoundException.class,
            PlaywrightTestNotFoundException.class
    })
    public ResponseEntity<ApiErrorResponse> handleNotFound(
            RuntimeException exception,
            HttpServletRequest request
    ) {
        return response(
                HttpStatus.NOT_FOUND,
                "RESOURCE_NOT_FOUND",
                exception.getMessage(),
                request
        );
    }

    @ExceptionHandler(TestCasesRequiredException.class)
    public ResponseEntity<ApiErrorResponse> handleTestCasesRequired(
            TestCasesRequiredException exception,
            HttpServletRequest request
    ) {
        return response(
                HttpStatus.CONFLICT,
                "TEST_CASES_REQUIRED",
                exception.getMessage(),
                request
        );
    }

    @ExceptionHandler(AiConfigurationException.class)
    public ResponseEntity<ApiErrorResponse> handleAiConfiguration(
            AiConfigurationException exception,
            HttpServletRequest request
    ) {
        return response(
                HttpStatus.SERVICE_UNAVAILABLE,
                "AI_PROVIDER_NOT_CONFIGURED",
                exception.getMessage(),
                request
        );
    }

    @ExceptionHandler(AiGenerationException.class)
    public ResponseEntity<ApiErrorResponse> handleAiGeneration(
            AiGenerationException exception,
            HttpServletRequest request
    ) {
        return response(
                HttpStatus.BAD_GATEWAY,
                "AI_GENERATION_FAILED",
                exception.getMessage(),
                request
        );
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ApiErrorResponse> handleUnexpected(HttpServletRequest request) {
        return response(
                HttpStatus.INTERNAL_SERVER_ERROR,
                "INTERNAL_SERVER_ERROR",
                "An unexpected error occurred",
                request
        );
    }

    private static ResponseEntity<ApiErrorResponse> response(
            HttpStatus status,
            String code,
            String message,
            HttpServletRequest request
    ) {
        return response(status, code, message, request, Map.of());
    }

    private static ResponseEntity<ApiErrorResponse> response(
            HttpStatus status,
            String code,
            String message,
            HttpServletRequest request,
            Map<String, String> fieldErrors
    ) {
        ApiErrorResponse body = new ApiErrorResponse(
                OffsetDateTime.now(),
                status.value(),
                status.getReasonPhrase(),
                code,
                message,
                request.getRequestURI(),
                fieldErrors
        );
        return ResponseEntity.status(status).body(body);
    }
}
