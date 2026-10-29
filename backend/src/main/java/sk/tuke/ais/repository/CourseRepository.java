package sk.tuke.ais.repository;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import sk.tuke.ais.domain.Course;

import java.util.List;
import java.util.Optional;

public interface CourseRepository extends JpaRepository<Course, Long> {

    Optional<Course> findByCode(String code);

    boolean existsByCodeAndIdNot(String code, Long id);

    boolean existsByPrerequisites_Id(Long prerequisiteId);

    /** Zámok riadku predmetu: serializuje súbežné zápisy na ten istý predmet. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select c from Course c where c.id = :id")
    Optional<Course> findByIdForUpdate(@Param("id") Long id);

    /** Jeden dotaz namiesto N+1 pri načítaní prerekvizít. */
    @Query("select distinct c from Course c left join fetch c.prerequisites order by c.code")
    List<Course> findAllWithPrerequisites();
}
