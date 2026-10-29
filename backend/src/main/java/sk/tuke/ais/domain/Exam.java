package sk.tuke.ais.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Entity
@Table(name = "exams")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Exam {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "course_id", nullable = false)
    private Course course;

    @Column(name = "date_time", nullable = false)
    private LocalDateTime dateTime;

    @Column(nullable = false, length = 50)
    private String room;

    @Column(nullable = false)
    private int capacity;

    @Column(name = "occupied_places", nullable = false)
    private int occupiedPlaces;

    @Version
    private long version;

    public Exam(Course course, LocalDateTime dateTime, String room, int capacity) {
        if (course == null || dateTime == null || room == null || room.isBlank()) {
            throw new IllegalArgumentException("Predmet, dátum, čas a miestnosť skúšky sú povinné.");
        }
        if (capacity < 1) {
            throw new IllegalArgumentException("Kapacita skúšky musí byť aspoň 1.");
        }
        this.course = course;
        this.dateTime = dateTime;
        this.room = room;
        this.capacity = capacity;
        this.occupiedPlaces = 0;
    }

    public void reservePlace() {
        if (occupiedPlaces >= capacity) {
            throw new IllegalStateException("Skúška už nemá voľné miesto.");
        }
        occupiedPlaces++;
    }

    public void releasePlace() {
        if (occupiedPlaces <= 0) {
            throw new IllegalStateException("Obsadenosť skúšky už je nulová.");
        }
        occupiedPlaces--;
    }
}
