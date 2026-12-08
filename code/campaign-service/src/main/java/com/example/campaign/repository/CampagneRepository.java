package com.example.campaign.repository;

import com.example.campaign.entity.Campagne;
import com.example.campaign.entity.StatutCampagne;
import java.time.LocalDate;
import java.util.Collection;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface CampagneRepository extends JpaRepository<Campagne, UUID> {

    List<Campagne> findByStatutInAndDateFinBefore(Collection<StatutCampagne> statuts, LocalDate date);

    /** Statistiques : chaque ligne vaut {statut, nombre}. */
    @Query("select c.statut, count(c) from Campagne c group by c.statut")
    List<Object[]> compterParStatut();
}
