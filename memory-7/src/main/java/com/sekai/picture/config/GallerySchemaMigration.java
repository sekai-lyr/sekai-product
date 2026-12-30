package com.sekai.picture.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

import java.sql.Connection;
import java.util.HashSet;
import java.util.Locale;

/** Additive migration for existing local libraries; never rebuilds existing tables. */
@Component
public class GallerySchemaMigration implements ApplicationRunner {

    private static final Logger LOG = LoggerFactory.getLogger(GallerySchemaMigration.class);
    private static final String TABLE = "sekai_picture_wallpaper";
    private static final String HASH_INDEX = "uk_picture_user_hash";

    private final JdbcTemplate jdbc;

    public GallerySchemaMigration(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public void run(ApplicationArguments args) {
        try {
            jdbc.execute((org.springframework.jdbc.core.ConnectionCallback<Void>) this::migrate);
        } catch (Exception e) {
            LOG.warn("Gallery schema migration skipped: {}", e.getMessage());
        }
    }

    private Void migrate(Connection connection) throws java.sql.SQLException {
        var columns = new HashSet<String>();
        try (var statement = connection.createStatement();
             var rows = statement.executeQuery("SELECT * FROM " + TABLE + " WHERE 1=0")) {
            var meta = rows.getMetaData();
            for (int i = 1; i <= meta.getColumnCount(); i++) {
                columns.add(meta.getColumnName(i).toLowerCase(Locale.ROOT));
            }
        } catch (Exception missingTable) {
            LOG.warn("Table {} is not available yet; skipping additive migration", TABLE);
            return null;
        }

        try (var statement = connection.createStatement()) {
            if (!columns.contains("content_hash")) {
                statement.executeUpdate("ALTER TABLE " + TABLE + " ADD COLUMN content_hash VARCHAR(64)");
            }
            if (!columns.contains("deleted_at")) {
                statement.executeUpdate("ALTER TABLE " + TABLE + " ADD COLUMN deleted_at DATETIME");
            }
        }

        if (!hashIndexExists(connection)) {
            try (var statement = connection.createStatement()) {
                statement.executeUpdate(
                        "CREATE UNIQUE INDEX " + HASH_INDEX + " ON " + TABLE + " (user_id, content_hash)");
            } catch (Exception createFailure) {
                LOG.warn("Could not create index {}; duplicate content hashes may exist: {}",
                        HASH_INDEX, createFailure.getMessage());
            }
        }
        return null;
    }

    private boolean hashIndexExists(Connection connection) {
        for (String tableName : new String[]{TABLE, TABLE.toUpperCase(Locale.ROOT)}) {
            try (var indexes = connection.getMetaData().getIndexInfo(
                    connection.getCatalog(), connection.getSchema(), tableName, false, false)) {
                while (indexes.next()) {
                    if (HASH_INDEX.equalsIgnoreCase(indexes.getString("INDEX_NAME"))) {
                        return true;
                    }
                }
            } catch (Exception ignored) {
                // Try the next case variant before falling back to CREATE INDEX.
            }
        }
        return false;
    }
}
