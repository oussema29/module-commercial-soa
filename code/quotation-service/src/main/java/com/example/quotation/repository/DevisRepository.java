package com.example.quotation.repository;

import com.example.quotation.entity.Devis;
import com.example.quotation.entity.StatutDevis;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface DevisRepository extends JpaRepository<Devis, UUID>, JpaSpecificationExecutor<Devis> {

    long countByReferenceStartingWith(String prefixe);

    Optional<Devis> findByTokenReponse(String tokenReponse);

    List<Devis> findByStatutAndDateValiditeBefore(StatutDevis statut, LocalDate date);

    // Statistiques : chaque ligne vaut {statut, nombre} ; les sommes valent 0 quand aucun devis n'a ce statut
    @Query("select d.statut, count(d) from Devis d group by d.statut")
    List<Object[]> compterParStatut();

    @Query("select coalesce(sum(d.totalHT), 0) from Devis d where d.statut = :statut")
    BigDecimal sommeHTParStatut(@Param("statut") StatutDevis statut);

    @Query("select coalesce(sum(d.totalTTC), 0) from Devis d where d.statut = :statut")
    BigDecimal sommeTTCParStatut(@Param("statut") StatutDevis statut);
}
