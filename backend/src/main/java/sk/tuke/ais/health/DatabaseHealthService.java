package sk.tuke.ais.health;

import org.springframework.stereotype.Service;

import javax.sql.DataSource;
import java.sql.Connection;
import java.sql.SQLException;
import java.sql.Statement;

@Service
public class DatabaseHealthService {

    private static final int VALIDATION_TIMEOUT_SECONDS = 3;
    private static final String PROBE_QUERY = "SELECT 1";

    private final DataSource dataSource;

    public DatabaseHealthService(DataSource dataSource) {
        this.dataSource = dataSource;
    }

    /**
     * Overí reálnu dostupnosť databázy vykonaním jednoduchého dotazu.
     * Používa connection z poolu (HikariCP), takže zároveň nepriamo
     * overuje aj zdravie connection poolu.
     */
    public boolean isDatabaseReachable() {
        try (Connection connection = dataSource.getConnection()) {
            if (!connection.isValid(VALIDATION_TIMEOUT_SECONDS)) {
                return false;
            }
            try (Statement statement = connection.createStatement()) {
                statement.execute(PROBE_QUERY);
            }
            return true;
        } catch (SQLException ex) {
            return false;
        }
    }
}
