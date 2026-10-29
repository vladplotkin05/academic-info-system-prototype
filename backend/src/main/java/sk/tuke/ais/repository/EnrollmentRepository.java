package sk.tuke.ais.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import sk.tuke.ais.domain.Enrollment;
import sk.tuke.ais.domain.EnrollmentStatus;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.Set;

public interface EnrollmentRepository extends JpaRepository<Enrollment, Long> {

    boolean existsByCourseId(Long courseId);

    Optional<Enrollment> findFirstByStudentIdAndCourseIdAndStatusIn(
            Long studentId, Long courseId, Collection<EnrollmentStatus> statuses);

    long countByCourseIdAndStatus(Long courseId, EnrollmentStatus status);

    @Query("select e.course.id from Enrollment e where e.student.id = :studentId and e.status = :status")
    Set<Long> findCourseIdsByStudentIdAndStatus(@Param("studentId") Long studentId,
                                                @Param("status") EnrollmentStatus status);

    List<Enrollment> findAllByStudentIdAndStatus(Long studentId, EnrollmentStatus status);

    List<Enrollment> findAllByStudentIdAndStatusOrderByCourse_CodeAsc(Long studentId, EnrollmentStatus status);

    /** Obsadenosť všetkých predmetov naraz (pre GET /api/courses). */
    @Query("select e.course.id as courseId, count(e) as total from Enrollment e "
            + "where e.status = :status group by e.course.id")
    List<CourseOccupancy> countByCourse(@Param("status") EnrollmentStatus status);

    interface CourseOccupancy {
        Long getCourseId();
        long getTotal();
    }
}
