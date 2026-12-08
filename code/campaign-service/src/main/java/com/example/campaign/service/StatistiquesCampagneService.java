package com.example.campaign.service;

import com.example.campaign.dto.CampagneStatistiques;
import com.example.campaign.dto.PageResponse;
import com.example.campaign.dto.PerformancesCampagnes;
import com.example.campaign.entity.Campagne;
import com.example.campaign.entity.PerformanceCampagne;
import com.example.campaign.entity.StatutCampagne;
import com.example.campaign.repository.CampagneRepository;
import com.example.campaign.repository.InvitationRepository;
import java.math.BigDecimal;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class StatistiquesCampagneService {

    private final CampagneRepository campagnes;
    private final InvitationRepository invitations;

    public StatistiquesCampagneService(CampagneRepository campagnes, InvitationRepository invitations) {
        this.campagnes = campagnes;
        this.invitations = invitations;
    }

    public CampagneStatistiques statistiques() {
        Map<String, Long> parStatut = new LinkedHashMap<>();
        for (StatutCampagne s : StatutCampagne.values()) {
            parStatut.put(s.name(), 0L);
        }
        campagnes.compterParStatut().forEach(l -> parStatut.put(((StatutCampagne) l[0]).name(), (Long) l[1]));
        return new CampagneStatistiques(campagnes.count(), parStatut);
    }

    /** Même ordre que GET /campagnes (la plus récente d'abord). */
    public PerformancesCampagnes performances(int page, int taille) {
        Page<Campagne> resultat = campagnes.findAll(PageResponse.pageable(page, taille, Sort.by("dateDebut").descending()));
        List<PerformancesCampagnes.Ligne> lignes = resultat.getContent().stream().map(this::ligne).toList();
        return new PerformancesCampagnes(lignes, resultat.getNumber(), resultat.getSize(), resultat.getTotalElements(),
                totaux());
    }

    private PerformancesCampagnes.Ligne ligne(Campagne c) {
        PerformanceCampagne p = c.getPerformance();
        return new PerformancesCampagnes.Ligne(c.getId(), c.getNom(), c.getStatut().name(), p.getMontantPrevu(),
                p.getMontantDepense(), p.getImpressions(), p.getClics(), p.getProspectsGeneres(),
                invitations.countByCampagneIdAndRepondueLeIsNotNull(c.getId()), p.getDevisAcceptes(),
                p.getChiffreAffairesAttribue(),
                CalculPerformance.cpc(p.getMontantDepense(), p.getClics()),
                CalculPerformance.roi(p.getChiffreAffairesAttribue(), p.getMontantDepense()));
    }

    private PerformancesCampagnes.Totaux totaux() {
        BigDecimal prevu = BigDecimal.ZERO;
        BigDecimal depense = BigDecimal.ZERO;
        BigDecimal ca = BigDecimal.ZERO;
        long impressions = 0;
        long clics = 0;
        long prospects = 0;
        long acceptes = 0;
        for (Campagne c : campagnes.findAll()) {
            PerformanceCampagne p = c.getPerformance();
            if (p.getMontantPrevu() != null) {
                prevu = prevu.add(p.getMontantPrevu());
            }
            depense = depense.add(p.getMontantDepense());
            ca = ca.add(p.getChiffreAffairesAttribue());
            impressions += p.getImpressions();
            clics += p.getClics();
            prospects += p.getProspectsGeneres();
            acceptes += p.getDevisAcceptes();
        }
        return new PerformancesCampagnes.Totaux(prevu, depense, impressions, clics, prospects,
                invitations.countByRepondueLeIsNotNull(), acceptes, ca,
                CalculPerformance.cpc(depense, clics), CalculPerformance.roi(ca, depense));
    }
}
