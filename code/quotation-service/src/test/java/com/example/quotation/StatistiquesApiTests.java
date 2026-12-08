package com.example.quotation;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.example.quotation.entity.Devis;
import com.example.quotation.entity.StatutDevis;
import com.example.quotation.repository.DevisRepository;
import com.example.quotation.repository.DocumentRepository;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class StatistiquesApiTests {

    @Autowired
    MockMvc mvc;
    @Autowired
    DevisRepository devis;
    @Autowired
    DocumentRepository documents;

    int numero = 0;

    /** Base vide pour chaque test ; annulé à la fin du test. */
    @BeforeEach
    void baseVide() {
        documents.deleteAll();
        devis.deleteAll();
    }

    private void devis(StatutDevis statut, String ht, String ttc) {
        Devis d = new Devis();
        d.setReference("STAT-" + (++numero));
        d.setDate(LocalDate.now());
        d.setDateValidite(LocalDate.now().plusDays(30));
        d.setStatut(statut);
        d.setTotalHT(new BigDecimal(ht));
        d.setTotalTVA(new BigDecimal(ttc).subtract(new BigDecimal(ht)));
        d.setTotalTTC(new BigDecimal(ttc));
        d.setClientId(UUID.randomUUID());
        d.setClientNom("Client " + numero);
        d.setClientEmail("client" + numero + "@mail.tn");
        devis.save(d);
    }

    @Test
    void sansDevisLesMontantsValentZeroEtLeTauxEstNull() throws Exception {
        mvc.perform(get("/devis/statistiques"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.total").value(0))
                .andExpect(jsonPath("$.parStatut.BROUILLON").value(0))
                .andExpect(jsonPath("$.parStatut.ANNULE").value(0))
                .andExpect(jsonPath("$.montantHTAccepte").value(0))
                .andExpect(jsonPath("$.montantTTCEnAttente").value(0))
                .andExpect(jsonPath("$.tauxAcceptation").doesNotExist());
    }

    @Test
    void compteLesStatutsLesMontantsEtLeTaux() throws Exception {
        devis(StatutDevis.ACCEPTE, "1000.000", "1190.000");
        devis(StatutDevis.ACCEPTE, "500.000", "595.000");
        devis(StatutDevis.ACCEPTE, "250.500", "298.095");
        devis(StatutDevis.REFUSE, "800.000", "952.000");
        devis(StatutDevis.ENVOYE, "100.000", "119.000");
        devis(StatutDevis.ENVOYE, "200.000", "238.000");
        devis(StatutDevis.BROUILLON, "999.000", "1188.810");

        mvc.perform(get("/devis/statistiques"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.total").value(7))
                .andExpect(jsonPath("$.parStatut.ACCEPTE").value(3))
                .andExpect(jsonPath("$.parStatut.ENVOYE").value(2))
                .andExpect(jsonPath("$.parStatut.REFUSE").value(1))
                .andExpect(jsonPath("$.parStatut.BROUILLON").value(1))
                .andExpect(jsonPath("$.parStatut.EXPIRE").value(0))
                .andExpect(jsonPath("$.montantHTAccepte").value(1750.5))
                .andExpect(jsonPath("$.montantTTCAccepte").value(2083.095))
                .andExpect(jsonPath("$.montantTTCEnAttente").value(357.0))
                // 3 acceptés sur 4 réponses (le brouillon et les envoyés n'ont pas encore de réponse)
                .andExpect(jsonPath("$.tauxAcceptation").value(0.75));
    }
}
