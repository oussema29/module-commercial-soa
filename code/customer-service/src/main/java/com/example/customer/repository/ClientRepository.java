package com.example.customer.repository;

import com.example.customer.entity.Client;
import com.example.customer.entity.StatutClient;
import java.util.List;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

public interface ClientRepository extends JpaRepository<Client, UUID>, JpaSpecificationExecutor<Client> {

    boolean existsByEmailNormalise(String emailNormalise);

    boolean existsByEmailNormaliseAndIdNot(String emailNormalise, UUID id);

    // Spring Data lit "CategorieId" comme categorie.id
    boolean existsByCategorieId(UUID categorieId);

    Page<Client> findByCategorieIdAndStatut(UUID categorieId, StatutClient statut, Pageable pageable);

    // Statistiques : chaque ligne vaut {valeur, nombre}
    @Query("select c.statut, count(c) from Client c group by c.statut")
    List<Object[]> compterParStatut();

    @Query("select c.type, count(c) from Client c group by c.type")
    List<Object[]> compterParType();

    @Query("select c.categorie.id, count(c) from Client c where c.categorie is not null group by c.categorie.id")
    List<Object[]> compterParCategorie();

    @Query("select c.campagneSourceId, count(c) from Client c where c.campagneSourceId is not null group by c.campagneSourceId")
    List<Object[]> compterParCampagneSource();

    long countByCategorieIsNull();
}
