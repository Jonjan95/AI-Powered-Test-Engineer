package com.jonathanjansson.aipoweredtestengineer;

import com.jonathanjansson.aipoweredtestengineer.model.Project;
import com.jonathanjansson.aipoweredtestengineer.repository.ProjectRepository;
import org.flywaydb.core.Flyway;
import org.flywaydb.core.api.MigrationInfo;
import org.flywaydb.core.api.MigrationState;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.jdbc.core.JdbcTemplate;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest
@Testcontainers
class PostgresIntegrationTest {

    @Container
    @ServiceConnection
    static final PostgreSQLContainer<?> postgres = new PostgreSQLContainer<>("postgres:16-alpine");

    @Autowired
    private Flyway flyway;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Autowired
    private ProjectRepository projectRepository;

    @Test
    void applicationContextStartsWithPostgres() {
        assertThat(postgres.isRunning()).isTrue();
    }

    @Test
    void flywayMigrationsRunSuccessfullyAgainstPostgres() {
        MigrationInfo[] migrations = flyway.info().all();

        assertThat(migrations)
                .isNotEmpty()
                .allSatisfy(migration -> assertThat(migration.getState()).isEqualTo(MigrationState.SUCCESS));

        Integer projectTableCount = jdbcTemplate.queryForObject(
                "select count(*) from information_schema.tables where table_schema = 'public' and table_name = 'projects'",
                Integer.class
        );
        Integer testRecordTableCount = jdbcTemplate.queryForObject(
                "select count(*) from information_schema.tables where table_schema = 'public' and table_name = 'test_record'",
                Integer.class
        );

        assertThat(projectTableCount).isOne();
        assertThat(testRecordTableCount).isZero();
    }

    @Test
    void projectRepositoryPersistsAndReadsDataFromPostgres() {
        Project savedProject = projectRepository.saveAndFlush(
                new Project("Integration test project", "Stored in disposable PostgreSQL")
        );

        Optional<Project> reloadedProject = projectRepository.findById(savedProject.getId());

        assertThat(reloadedProject)
                .isPresent()
                .get()
                .satisfies(project -> {
                    assertThat(project.getName()).isEqualTo("Integration test project");
                    assertThat(project.getDescription()).isEqualTo("Stored in disposable PostgreSQL");
                    assertThat(project.getCreatedAt()).isNotNull();
                    assertThat(project.getUpdatedAt()).isNotNull();
                });
    }
}
