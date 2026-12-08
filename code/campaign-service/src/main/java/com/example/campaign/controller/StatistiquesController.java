package com.example.campaign.controller;

import com.example.campaign.dto.CampagneStatistiques;
import com.example.campaign.dto.PerformancesCampagnes;
import com.example.campaign.service.StatistiquesCampagneService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** Chiffres des tableaux de bord. Les chemins fixes passent avant /campagnes/{id} (voir SecurityConfig). */
@RestController
@RequestMapping("/campagnes")
public class StatistiquesController {

    private final StatistiquesCampagneService service;

    public StatistiquesController(StatistiquesCampagneService service) {
        this.service = service;
    }

    @GetMapping("/statistiques")
    public CampagneStatistiques statistiques() {
        return service.statistiques();
    }

    @GetMapping("/performances")
    public PerformancesCampagnes performances(@RequestParam(defaultValue = "0") int page,
                                              @RequestParam(defaultValue = "20") int taille) {
        return service.performances(page, taille);
    }
}
