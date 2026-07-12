package com.jonathanjansson.aipoweredtestengineer.ai;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import java.net.URI;

@RestControllerAdvice
public class AiExceptionHandler {

    @ExceptionHandler(AiGenerationException.class)
    public ProblemDetail handleAiGeneration(
            AiGenerationException exception,
            HttpServletRequest request
    ) {
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(
                HttpStatus.BAD_GATEWAY,
                exception.getMessage()
        );
        problem.setTitle("AI generation failed");
        problem.setInstance(URI.create(request.getRequestURI()));
        return problem;
    }
}
