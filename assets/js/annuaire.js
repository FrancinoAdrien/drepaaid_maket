// ============================================
// ANNUAIRE DATA & FUNCTIONS
// ============================================
const contactsData = [
    { name: "CHU Antananarivo", region: "Analamanga", phone: "+261 20 22 123 45", specialty: "Hôpital général" },
    { name: "Dr. Rakotoarisoa", region: "Analamanga", phone: "+261 34 12 345 67", specialty: "Hématologue" },
    { name: "Centre médical Mahamasina", region: "Analamanga", phone: "+261 20 22 234 56", specialty: "Centre de santé" },
    { name: "Hôpital de Toamasina", region: "Atsinanana", phone: "+261 20 53 123 45", specialty: "Hôpital régional" },
    { name: "Dr. Randriamampionona", region: "Atsinanana", phone: "+261 32 45 678 90", specialty: "Pédiatre" },
    { name: "Centre de santé Andravoahangy", region: "Analamanga", phone: "+261 34 98 765 43", specialty: "Centre de soins" },
    { name: "Hôpital d'Antsirabe", region: "Vakinankaratra", phone: "+261 20 44 567 89", specialty: "Hôpital régional" },
    { name: "Dr. Rasoamanana", region: "Haute Matsiatra", phone: "+261 33 12 345 67", specialty: "Généraliste" },
    { name: "Centre médical Majunga", region: "Boeny", phone: "+261 20 62 345 67", specialty: "Centre polyvalent" },
    { name: "Hôpital de Diego", region: "Diana", phone: "+261 20 82 456 78", specialty: "Hôpital régional" },
    { name: "Dr. Andriamihaja", region: "Vakinankaratra", phone: "+261 34 56 789 01", specialty: "Hématologue" },
    { name: "Pharmacie de la gare", region: "Analamanga", phone: "+261 20 22 345 67", specialty: "Pharmacie" }
];

let currentRegion = 'all';
let searchTerm = '';

function displayContacts() {
    const contactsList = document.getElementById('contactsList');
    if (!contactsList) return;

    let filteredContacts = contactsData;
    
    if (currentRegion !== 'all') {
        filteredContacts = filteredContacts.filter(contact => contact.region === currentRegion);
    }
    
    if (searchTerm) {
        filteredContacts = filteredContacts.filter(contact => 
            contact.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            contact.region.toLowerCase().includes(searchTerm.toLowerCase()) ||
            contact.specialty.toLowerCase().includes(searchTerm.toLowerCase())
        );
    }
    
    contactsList.innerHTML = filteredContacts.map((contact, index) => `
        <div class="contact-card reveal" style="transition-delay: ${index * 0.05}s">
            <h3>${contact.name}</h3>
            <div class="region"><i class="fas fa-map-marker-alt"></i> ${contact.region}</div>
            <div class="phone"><i class="fas fa-phone"></i> ${contact.phone}</div>
            <div class="specialty"><i class="fas fa-stethoscope"></i> ${contact.specialty}</div>
        </div>
    `).join('');
    
    setTimeout(initScrollReveal, 100);
}

function filterByRegion(region) {
    currentRegion = region;
    displayContacts();
    
    document.querySelectorAll('.region-filters .filter-btn').forEach(btn => {
        btn.classList.remove('active');
        const btnText = btn.textContent.trim();
        if ((region === 'all' && btnText === 'Toutes') || btnText === region) {
            btn.classList.add('active');
        }
    });
}

function searchContacts() {
    const searchInput = document.getElementById('searchInput');
    searchTerm = searchInput?.value || '';
    displayContacts();
}

// Auto init when script loads
document.addEventListener('DOMContentLoaded', () => {
    if (document.getElementById('contactsList')) {
        displayContacts();
    }
    
    const searchInput = document.getElementById('searchInput');
    if (searchInput) {
        searchInput.addEventListener('keyup', (e) => {
            if (e.key === 'Enter') searchContacts();
        });
    }
});
