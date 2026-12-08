package com.example.customer;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.example.customer.messaging.ProspectGenereEvent;
import com.example.customer.repository.CategorieRepository;
import com.example.customer.repository.ClientRepository;
import com.example.customer.repository.ContactRepository;
import com.example.customer.repository.InteractionRepository;
import com.example.customer.service.ProspectService;
import com.jayway.jsonpath.JsonPath;
import java.time.Instant;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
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
    ProspectService prospects;
    @Autowired
    InteractionRepository interactions;
    @Autowired
    ContactRepository contacts;
    @Autowired
    ClientRepository clients;
    @Autowired
    CategorieRepository categories;

    /** Base vide pour chaque test (d'autres tests non transactionnels peuvent laisser des fiches) ; annulé à la fin du test. */
    @BeforeEach
    void baseVide() {
        interactions.deleteAll();
        contacts.deleteAll();
        clients.deleteAll();
        categories.deleteAll();
    }

    private String creer(String url, String corps) throws Exception {
        String json = mvc.perform(post(url).contentType(MediaType.APPLICATION_JSON).content(corps))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        return JsonPath.read(json, "$.id");
    }

    private void formulaire(UUID campagne, String nom, String email) {
        prospects.traiter(new ProspectGenereEvent(UUID.randomUUID(), "ProspectGenere", Instant.now(), campagne,
                "PARTICULIER", nom, null, email, null));
    }

    @Test
    void sansAucuneFicheToutVautZero() throws Exception {
        mvc.perform(get("/clients/statistiques"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.total").value(0))
                .andExpect(jsonPath("$.parStatut.PROSPECT").value(0))
                .andExpect(jsonPath("$.parStatut.CLIENT").value(0))
                .andExpect(jsonPath("$.parStatut.INACTIF").value(0))
                .andExpect(jsonPath("$.parType.ENTREPRISE").value(0))
                .andExpect(jsonPath("$.sansCategorie").value(0))
                .andExpect(jsonPath("$.venusDeCampagnes").value(0))
                .andExpect(jsonPath("$.parCampagneSource.length()").value(0));
    }

    @Test
    void compteParStatutTypeCategorieEtCampagneDOrigine() throws Exception {
        String pme = creer("/categories", "{\"nom\":\"PME\"}");
        creer("/categories", "{\"nom\":\"Grands comptes\"}");
        creer("/clients", "{\"type\":\"ENTREPRISE\",\"nom\":\"Atlas\",\"email\":\"a@atlas.tn\",\"categorieId\":\"" + pme
                + "\",\"statut\":\"CLIENT\"}");
        creer("/clients", "{\"type\":\"ENTREPRISE\",\"nom\":\"Médina\",\"email\":\"m@medina.tn\",\"categorieId\":\"" + pme + "\"}");

        UUID hiver = UUID.randomUUID();
        UUID salon = UUID.randomUUID();
        formulaire(hiver, "Sonia", "sonia@mail.tn");
        formulaire(hiver, "Yassine", "yassine@mail.tn");
        formulaire(hiver, "Atlas encore", "A@atlas.tn");   // e-mail déjà connu : aucune fiche, rien n'est compté
        formulaire(salon, "Hédi", "hedi@mail.tn");

        mvc.perform(get("/clients/statistiques"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.total").value(5))
                .andExpect(jsonPath("$.parStatut.PROSPECT").value(4))
                .andExpect(jsonPath("$.parStatut.CLIENT").value(1))
                .andExpect(jsonPath("$.parStatut.INACTIF").value(0))
                .andExpect(jsonPath("$.parType.ENTREPRISE").value(2))
                .andExpect(jsonPath("$.parType.PARTICULIER").value(3))
                // triées par nom, la catégorie vide est présente avec 0
                .andExpect(jsonPath("$.parCategorie[0].nom").value("Grands comptes"))
                .andExpect(jsonPath("$.parCategorie[0].total").value(0))
                .andExpect(jsonPath("$.parCategorie[1].nom").value("PME"))
                .andExpect(jsonPath("$.parCategorie[1].total").value(2))
                .andExpect(jsonPath("$.sansCategorie").value(3))
                .andExpect(jsonPath("$.venusDeCampagnes").value(3))
                .andExpect(jsonPath("$.parCampagneSource[?(@.campagneId=='" + hiver + "')].total").value(2))
                .andExpect(jsonPath("$.parCampagneSource[?(@.campagneId=='" + salon + "')].total").value(1));

        // Même nombre que la liste filtrée par campagne d'origine
        mvc.perform(get("/clients").param("campagneSourceId", hiver.toString()))
                .andExpect(jsonPath("$.total").value(2));
    }
}
