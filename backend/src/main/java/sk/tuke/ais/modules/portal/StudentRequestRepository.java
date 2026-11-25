package sk.tuke.ais.modules.portal;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface StudentRequestRepository extends JpaRepository<StudentRequest, Long> {

    List<StudentRequest> findAllByOrderByCreatedAtDesc();

    List<StudentRequest> findAllByStudent_IdOrderByCreatedAtDesc(Long studentId);
}
