package com.example.customer.service;

import com.example.customer.dto.ClientStatistiques;
import com.example.customer.entity.StatutClient;
import com.example.customer.entity.TypeClient;
import com.example.customer.repository.CategorieRepository;
import com.example.customer.repository.ClientRepository;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class StatistiquesClientService {

    private final ClientRepository clients;
    private final CategorieRepository categories;

    public StatistiquesClientService(ClientRepository clients, CategorieRepository categories) {
        this.clients = clients;
        this.categories = categories;
    }

    public ClientStatistiques calculer() {
        Map<String, Long> parStatut = new LinkedHashMap<>();
        for (StatutClient s : StatutClient.values()) {
            parStatut.put(s.name(), 0L);
        }
        clients.compterParStatut().forEach(l -> parStatut.put(((StatutClient) l[0]).name(), (Long) l[1]));

        Map<String, Long> parType = new LinkedHashMap<>();
        for (TypeClient t : TypeClient.values()) {
            parType.put(t.name(), 0L);
        }
        clients.compterParType().forEach(l -> parType.put(((TypeClient) l[0]).name(), (Long) l[1]));

        // Toutes les catégories, même sans client (0)
        Map<UUID, Long> nbParCategorie = new LinkedHashMap<>();
        clients.compterParCategorie().forEach(l -> nbParCategorie.put((UUID) l[0], (Long) l[1]));
        List<ClientStatistiques.ParCategorie> parCategorie = categories.findAll(Sort.by("nom")).stream()
                .map(c -> new ClientStatistiques.ParCategorie(c.getId(), c.getNom(), nbParCategorie.getOrDefault(c.getId(), 0L)))
                .toList();

        List<ClientStatistiques.ParCampagne> parCampagne = clients.compterParCampagneSource().stream()
                .map(l -> new ClientStatistiques.ParCampagne((UUID) l[0], (Long) l[1]))
                .toList();
        long venus = parCampagne.stream().mapToLong(ClientStatistiques.ParCampagne::total).sum();

        return new ClientStatistiques(clients.count(), parStatut, parType, parCategorie,
                clients.countByCategorieIsNull(), venus, parCampagne);
    }
}
