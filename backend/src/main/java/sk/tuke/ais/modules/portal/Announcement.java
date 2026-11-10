package sk.tuke.ais.modules.portal;

import jakarta.persistence.*;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;

@Entity
@Table(name = "announcements")
@Getter
@Setter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Announcement {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "faculty_code", nullable = false, length = 20)
    private String facultyCode = "TUKE";

    @Column(nullable = false, length = 40)
    private String category = "OZNAM";

    @Column(nullable = false, length = 255)
    private String title;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String body;

    @Column(name = "author_name", nullable = false, length = 120)
    private String authorName;

    @Column(nullable = false)
    private boolean important = false;

    @Column(name = "published_at", nullable = false)
    private Instant publishedAt = Instant.now();

    public Announcement(String facultyCode, String category, String title,
                        String body, String authorName, boolean important) {
        this.facultyCode = facultyCode;
        this.category = category;
        this.title = title;
        this.body = body;
        this.authorName = authorName;
        this.important = important;
        this.publishedAt = Instant.now();
    }
}
