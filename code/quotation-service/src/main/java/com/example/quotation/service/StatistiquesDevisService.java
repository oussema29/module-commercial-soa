package com.example.quotation.service;

import com.example.quotation.dto.DevisStatistiques;
import com.example.quotation.entity.StatutDevis;
import com.example.quotation.repository.DevisRepository;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.LinkedHashMap;
import java.util.Map;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class StatistiquesDevisService {

    private final DevisRepository devis;

    public StatistiquesDevisService(DevisRepository devis) {
        this.devis = devis;
    }

    public DevisStatistiques calculer() {
        Map<String, Long> parStatut = new LinkedHashMap<>();
        for (StatutDevis s : StatutDevis.values()) {
            parStatut.put(s.name(), 0L);
        }
        devis.compterParStatut().forEach(l -> parStatut.put(((StatutDevis) l[0]).name(), (Long) l[1]));

        long acceptes = parStatut.get(StatutDevis.ACCEPTE.name());
        long reponses = acceptes + parStatut.get(StatutDevis.REFUSE.name()) + parStatut.get(StatutDevis.EXPIRE.name());
        BigDecimal taux = reponses == 0 ? null
                : BigDecimal.valueOf(acceptes).divide(BigDecimal.valueOf(reponses), 3, RoundingMode.HALF_UP);

        return new DevisStatistiques(devis.count(), parStatut,
                devis.sommeHTParStatut(StatutDevis.ACCEPTE),
                devis.sommeTTCParStatut(StatutDevis.ACCEPTE),
                devis.sommeTTCParStatut(StatutDevis.ENVOYE),
                taux);
    }
}
