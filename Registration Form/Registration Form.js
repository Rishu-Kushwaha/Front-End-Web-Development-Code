document.addEventListener('DOMContentLoaded', function() {
    const form = document.getElementById('registrationForm');
    const submitBtn = document.getElementById('submitBtn');
    const resetBtn = document.getElementById('resetBtn');
    const successModal = document.getElementById('successModal');
    const closeModal = document.getElementById('closeModal');
    const refId = document.getElementById('refId');

    // Comprehensive global schools/universities database
    const schoolsDatabase = [
        // USA
        "Harvard University", "Stanford University", "Massachusetts Institute of Technology (MIT)", "California Institute of Technology (Caltech)",
        "University of Chicago", "Princeton University", "Yale University", "Columbia University", "University of Pennsylvania",
        "Johns Hopkins University", "Northwestern University", "Duke University", "Dartmouth College", "Brown University",
        "Cornell University", "University of California, Berkeley", "University of California, Los Angeles (UCLA)",
        "University of California, San Diego (UCSD)", "University of Michigan", "University of Virginia", "Carnegie Mellon University",
        "New York University (NYU)", "University of Texas at Austin", "University of Wisconsin-Madison", "University of Illinois Urbana-Champaign",
        "Georgia Institute of Technology", "University of Washington", "University of North Carolina at Chapel Hill",
        "Boston University", "University of Southern California (USC)", "University of Florida", "University of Maryland",
        "Pennsylvania State University", "Ohio State University", "University of Minnesota", "Arizona State University",
        "Indiana University", "Michigan State University", "Rutgers University", "University of Pittsburgh",
        "Virginia Tech", "University of Colorado Boulder", "University of Arizona", "University of Utah",
        "Iowa State University", "Kansas State University", "Louisiana State University", "Mississippi State University",
        "University of Alabama", "Auburn University", "University of Arkansas", "University of Connecticut",
        "University of Delaware", "University of Georgia", "University of Hawaii", "University of Idaho",
        "University of Iowa", "University of Kansas", "University of Kentucky", "University of Maine",
        "University of Massachusetts", "University of Missouri", "University of Montana", "University of Nebraska",
        "University of Nevada", "University of New Hampshire", "University of New Mexico", "University of North Dakota",
        "University of Oklahoma", "University of Oregon", "University of Rhode Island", "University of South Carolina",
        "University of South Dakota", "University of Tennessee", "University of Vermont", "University of West Virginia",
        "University of Wyoming", "West Virginia University",
        
        // UK
        "University of Oxford", "University of Cambridge", "Imperial College London", "London School of Economics (LSE)",
        "University College London (UCL)", "King's College London", "University of Edinburgh", "University of Manchester",
        "University of Bristol", "University of Warwick", "University of Glasgow", "University of Sheffield",
        "University of Birmingham", "University of Leeds", "University of Nottingham", "University of Southampton",
        "University of Liverpool", "Newcastle University", "Queen Mary University of London", "Lancaster University",
        "University of York", "University of Exeter", "University of Sussex", "University of East Anglia",
        "University of Reading", "University of Surrey", "Royal Holloway", "Birkbeck, University of London",
        "SOAS University of London", "Goldsmiths, University of London", "City, University of London",
        "Brunel University", "University of Westminster", "Middlesex University", "University of Hertfordshire",
        
        // Canada
        "University of Toronto", "University of British Columbia", "McGill University", "University of Alberta",
        "McMaster University", "University of Montreal", "University of Waterloo", "Western University",
        "University of Calgary", "Queen's University", "Dalhousie University", "Simon Fraser University",
        "University of Ottawa", "University of Victoria", "University of Saskatchewan", "University of Manitoba",
        "York University", "Carleton University", "Concordia University", "Ryerson University",
        
        // Australia
        "Australian National University", "University of Melbourne", "University of Sydney", "University of New South Wales (UNSW)",
        "University of Queensland", "Monash University", "University of Western Australia", "University of Adelaide",
        "University of Technology Sydney", "Macquarie University", "Queensland University of Technology", "RMIT University",
        "Deakin University", "Griffith University", "Curtin University", "University of Wollongong",
        
        // India
        "Indian Institute of Technology Bombay (IIT Bombay)", "Indian Institute of Technology Delhi (IIT Delhi)",
        "Indian Institute of Technology Madras (IIT Madras)", "Indian Institute of Technology Kanpur (IIT Kanpur)",
        "Indian Institute of Technology Kharagpur (IIT Kharagpur)", "Indian Institute of Technology Roorkee (IIT Roorkee)",
        "Indian Institute of Technology Guwahati (IIT Guwahati)", "Indian Institute of Science (IISc Bangalore)",
        "Delhi University", "Jawaharlal Nehru University (JNU)", "Banaras Hindu University (BHU)",
        "University of Hyderabad", "Anna University", "Jadavpur University", "University of Mumbai",
        "University of Calcutta", "University of Madras", "Panjab University", "Aligarh Muslim University (AMU)",
        "Jamia Millia Islamia", "Vellore Institute of Technology (VIT)", "Birla Institute of Technology (BITS Pilani)",
        "Manipal Academy of Higher Education", "Amrita Vishwa Vidyapeetham", "SRM Institute of Science and Technology",
        
        // Europe
        "ETH Zurich", "EPFL Lausanne", "University of Zurich", "University of Geneva", "University of Basel",
        "Technical University of Munich", "Ludwig Maximilian University of Munich", "Heidelberg University",
        "Humboldt University of Berlin", "Free University of Berlin", "Technical University of Berlin",
        "University of Bonn", "University of Cologne", "University of Freiburg", "University of Tubingen",
        "University of Gottingen", "University of Hamburg", "University of Frankfurt", "University of Stuttgart",
        "University of Copenhagen", "Technical University of Denmark", "University of Aarhus", "University of Southern Denmark",
        "KU Leuven", "Ghent University", "University of Antwerp", "Vrije Universiteit Brussel",
        "University of Amsterdam", "Delft University of Technology", "Eindhoven University of Technology",
        "University of Leiden", "Utrecht University", "Erasmus University Rotterdam", "University of Groningen",
        "Sorbonne University", "Paris Sciences et Lettres (PSL)", "Ecole Polytechnique", "Ecole Normale Superieure",
        "University of Paris-Saclay", "Sciences Po", "HEC Paris", "INSEAD",
        "University of Barcelona", "Autonomous University of Barcelona", "University of Madrid", "Complutense University of Madrid",
        "Polytechnic University of Madrid", "University of Valencia", "University of Seville", "University of Granada",
        "University of Bologna", "University of Milan", "Politecnico di Milano", "Sapienza University of Rome",
        "University of Padua", "University of Turin", "University of Pisa", "University of Florence",
        "University of Vienna", "Vienna University of Technology", "University of Innsbruck", "University of Graz",
        "University of Warsaw", "Jagiellonian University", "Warsaw University of Technology", "AGH University of Science and Technology",
        "University of Helsinki", "Aalto University", "University of Turku", "University of Oulu",
        "University of Oslo", "Norwegian University of Science and Technology", "University of Bergen", "University of Tromso",
        "Stockholm University", "Uppsala University", "KTH Royal Institute of Technology", "Chalmers University of Technology",
        "Lund University", "University of Gothenburg", "Linkoping University", "Umea University",
        
        // Asia (Other)
        "National University of Singapore (NUS)", "Nanyang Technological University (NTU)", "Singapore Management University",
        "University of Tokyo", "Kyoto University", "Osaka University", "Tokyo Institute of Technology", "Tohoku University",
        "Nagoya University", "Hokkaido University", "Kyushu University", "Keio University", "Waseda University",
        "Seoul National University", "KAIST", "POSTECH", "Yonsei University", "Korea University", "Sungkyunkwan University",
        "Peking University", "Tsinghua University", "Fudan University", "Shanghai Jiao Tong University", "Zhejiang University",
        "Nanjing University", "University of Science and Technology of China", "Wuhan University", "Xi'an Jiaotong University",
        "Sun Yat-sen University", "Huazhong University of Science and Technology", "Harbin Institute of Technology",
        "National Taiwan University", "National Tsing Hua University", "National Cheng Kung University", "National Chiao Tung University",
        "University of Hong Kong", "Chinese University of Hong Kong", "Hong Kong University of Science and Technology",
        "Hong Kong Polytechnic University", "City University of Hong Kong",
        
        // Middle East
        "King Abdullah University of Science and Technology (KAUST)", "King Fahd University of Petroleum and Minerals",
        "King Saud University", "American University of Beirut", "University of Jordan", "Qatar University",
        "United Arab Emirates University", "Khalifa University", "American University of Sharjah",
        
        // Africa
        "University of Cape Town", "University of Witwatersrand", "Stellenbosch University", "University of Pretoria",
        "University of Nairobi", "University of Ghana", "Makerere University", "University of Dar es Salaam",
        "American University in Cairo", "Cairo University", "Ain Shams University", "University of Alexandria",
        
        // South America
        "University of Sao Paulo", "State University of Campinas", "Federal University of Rio de Janeiro",
        "Pontifical Catholic University of Rio de Janeiro", "University of Buenos Aires", "National University of La Plata",
        "University of Chile", "Pontifical Catholic University of Chile", "University of the Andes (Colombia)",
        "National University of Colombia", "University of Buenos Aires", "University of Montevideo"
    ];

    // Initialize datalist with schools
    const schoolsDatalist = document.getElementById('schoolsList');
    schoolsDatabase.forEach(school => {
        const option = document.createElement('option');
        option.value = school;
        schoolsDatalist.appendChild(option);
    });

    // Custom autocomplete for previousSchool
    const previousSchoolInput = document.getElementById('previousSchool');
    let autocompleteDropdown = null;
    let selectedIndex = -1;

    function createAutocompleteDropdown() {
        if (autocompleteDropdown) return;
        autocompleteDropdown = document.createElement('div');
        autocompleteDropdown.className = 'autocomplete-dropdown';
        autocompleteDropdown.style.cssText = `
            position: absolute;
            top: 100%;
            left: 0;
            right: 0;
            background: white;
            border: 2px solid #e0e0e0;
            border-top: none;
            border-radius: 0 0 8px 8px;
            max-height: 250px;
            overflow-y: auto;
            z-index: 100;
            box-shadow: 0 8px 25px rgba(0, 0, 0, 0.15);
            display: none;
        `;
        previousSchoolInput.parentNode.style.position = 'relative';
        previousSchoolInput.parentNode.appendChild(autocompleteDropdown);
    }

    function showAutocomplete(matches) {
        createAutocompleteDropdown();
        if (matches.length === 0) {
            autocompleteDropdown.style.display = 'none';
            return;
        }
        autocompleteDropdown.innerHTML = matches.map((school, index) => 
            `<div class="autocomplete-item" data-index="${index}" style="
                padding: 12px 16px;
                cursor: pointer;
                transition: background 0.2s;
                border-bottom: 1px solid #f0f0f0;
            ">${school}</div>`
        ).join('');
        autocompleteDropdown.style.display = 'block';
        selectedIndex = -1;
    }

    function hideAutocomplete() {
        if (autocompleteDropdown) {
            autocompleteDropdown.style.display = 'none';
        }
        selectedIndex = -1;
    }

    function filterSchools(query) {
        const lowerQuery = query.toLowerCase().trim();
        if (lowerQuery.length < 1) return [];
        return schoolsDatabase.filter(school => 
            school.toLowerCase().includes(lowerQuery)
        ).slice(0, 15);
    }

    previousSchoolInput.addEventListener('input', function() {
        const query = this.value;
        const matches = filterSchools(query);
        showAutocomplete(matches);
        if (this.classList.contains('error')) {
            validateField(this);
        }
    });

    previousSchoolInput.addEventListener('focus', function() {
        const query = this.value;
        const matches = filterSchools(query);
        showAutocomplete(matches);
    });

    previousSchoolInput.addEventListener('keydown', function(e) {
        if (!autocompleteDropdown || autocompleteDropdown.style.display === 'none') return;
        
        const items = autocompleteDropdown.querySelectorAll('.autocomplete-item');
        if (items.length === 0) return;

        if (e.key === 'ArrowDown') {
            e.preventDefault();
            selectedIndex = Math.min(selectedIndex + 1, items.length - 1);
            updateSelection(items);
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            selectedIndex = Math.max(selectedIndex - 1, -1);
            updateSelection(items);
        } else if (e.key === 'Enter') {
            e.preventDefault();
            if (selectedIndex >= 0 && items[selectedIndex]) {
                this.value = items[selectedIndex].textContent;
                hideAutocomplete();
                validateField(this);
            }
        } else if (e.key === 'Escape') {
            hideAutocomplete();
        } else if (e.key === 'Tab') {
            if (selectedIndex >= 0 && items[selectedIndex]) {
                this.value = items[selectedIndex].textContent;
                hideAutocomplete();
                validateField(this);
            } else {
                hideAutocomplete();
            }
        }
    });

    function updateSelection(items) {
        items.forEach((item, index) => {
            if (index === selectedIndex) {
                item.style.background = '#667eea';
                item.style.color = 'white';
                item.scrollIntoView({ block: 'nearest' });
            } else {
                item.style.background = '';
                item.style.color = '';
            }
        });
    }

    // Click handling for autocomplete items
    document.addEventListener('click', function(e) {
        if (e.target.classList.contains('autocomplete-item')) {
            previousSchoolInput.value = e.target.textContent;
            hideAutocomplete();
            validateField(previousSchoolInput);
        } else if (e.target !== previousSchoolInput && !autocompleteDropdown?.contains(e.target)) {
            hideAutocomplete();
        }
    });

    // Populate datalist as fallback
    const validators = {
        firstName: (value) => value.trim().length >= 2 || 'First name must be at least 2 characters',
        lastName: (value) => value.trim().length >= 2 || 'Last name must be at least 2 characters',
        motherName: (value) => value.trim().length >= 2 || "Mother's name must be at least 2 characters",
        bloodGroup: (value) => value !== '' || 'Please select a blood group',
        email: (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) || 'Please enter a valid email address',
        phone: (value) => {
            const num = String(value).trim();
            return num.length >= 10 && /^\d+$/.test(num) || 'Please enter a valid phone number (min 10 digits)';
        },
        dob: (value) => {
            if (!value) return 'Date of birth is required';
            const dob = new Date(value);
            const today = new Date();
            const age = today.getFullYear() - dob.getFullYear();
            const m = today.getMonth() - dob.getMonth();
            if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) {
                return age - 1 >= 16 || 'You must be at least 16 years old';
            }
            return age >= 16 || 'You must be at least 16 years old';
        },
        gender: (value) => value !== '' || 'Please select a gender',
        emergencyName: (value) => value.trim().length >= 2 || 'Emergency contact name must be at least 2 characters',
        emergencyRelationship: (value) => value !== '' || 'Please select a relationship',
        emergencyPhone: (value) => {
            const num = String(value).trim();
            return num.length >= 10 && /^\d+$/.test(num) || 'Please enter a valid emergency phone number (min 10 digits)';
        },
        address: (value) => value.trim().length >= 5 || 'Please enter a valid address',
        city: (value) => value.trim().length >= 2 || 'Please enter a valid city',
        state: (value) => value.trim().length >= 2 || 'Please enter a valid state/province',
        zip: (value) => {
            const num = String(value).trim();
            return /^\d{5}$/.test(num) || 'Please enter a valid 5-digit ZIP/Postal code';
        },
        country: (value) => value !== '' || 'Please select a country',
        program: (value) => value !== '' || 'Please select a program of study',
        year: (value) => value !== '' || 'Please select an academic year',
        previousSchool: (value) => value.trim().length >= 3 || 'Please enter your previous school name',
        gpa: (value) => value.trim().length > 0 || 'Please enter your GPA/Grade',
        graduationYear: (value) => {
            const year = parseInt(value);
            return (!isNaN(year) && year >= 2020 && year <= 2030) || 'Please enter a valid graduation year (2020-2030)';
        },
        studentPhoto: (value) => value.length > 0 || "Student's passport photo is required",
        parentPhoto: (value) => value.length > 0 || "Parent's passport photo is required",
        studentIdProof: (value) => value.length > 0 || "Student's ID proof is required",
        parentIdProof: (value) => value.length > 0 || "Parent's ID proof is required",
        terms: (value) => value === true || 'You must agree to the terms and conditions'
    };

    function showError(input, message) {
        const formGroup = input.closest('.form-group');
        const errorSpan = formGroup.querySelector('.error-message');
        input.classList.add('error');
        input.classList.remove('valid');
        errorSpan.textContent = message;
    }

    function showSuccess(input) {
        const formGroup = input.closest('.form-group');
        const errorSpan = formGroup.querySelector('.error-message');
        input.classList.remove('error');
        input.classList.add('valid');
        errorSpan.textContent = '';
    }

    function clearValidation(input) {
        const formGroup = input.closest('.form-group');
        const errorSpan = formGroup.querySelector('.error-message');
        input.classList.remove('error', 'valid');
        errorSpan.textContent = '';
    }

    function validateField(input) {
        const name = input.name;
        const validator = validators[name];
        if (!validator) return true;

        let value = input.value;
        if (input.type === 'checkbox') {
            value = input.checked;
        } else if (input.type === 'file') {
            value = input.files;
        }

        const result = validator(value);
        if (result === true) {
            showSuccess(input);
            return true;
        } else {
            showError(input, result);
            return false;
        }
    }

    function validateForm() {
        const inputs = form.querySelectorAll('input[required], select[required], textarea[required]');
        let isValid = true;
        let firstInvalid = null;

        inputs.forEach(input => {
            if (!validateField(input)) {
                isValid = false;
                if (!firstInvalid) firstInvalid = input;
            }
        });

        if (firstInvalid) {
            firstInvalid.focus();
            firstInvalid.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }

        return isValid;
    }

    function generateReferenceId() {
        const timestamp = Date.now().toString(36).toUpperCase();
        const random = Math.random().toString(36).substring(2, 8).toUpperCase();
        return `REG-${timestamp}-${random}`;
    }

    function showModal() {
        refId.textContent = generateReferenceId();
        successModal.classList.remove('hidden');
        document.body.style.overflow = 'hidden';
    }

    function hideModal() {
        successModal.classList.add('hidden');
        document.body.style.overflow = '';
    }

    form.querySelectorAll('input, select, textarea').forEach(input => {
        input.addEventListener('blur', function() {
            if (this.hasAttribute('required') || this.value) {
                validateField(this);
            }
        });

        input.addEventListener('input', function() {
            if (this.classList.contains('error')) {
                validateField(this);
            }
        });

        if (input.type === 'checkbox' || input.type === 'file') {
            input.addEventListener('change', function() {
                validateField(this);
            });
        }
    });

    form.addEventListener('submit', async function(e) {
        e.preventDefault();

        if (!validateForm()) {
            return;
        }

        submitBtn.disabled = true;
        submitBtn.textContent = 'Registering...';

        await new Promise(resolve => setTimeout(resolve, 1500));

        const formData = new FormData(form);
        const data = Object.fromEntries(formData.entries());
        data.financialAid = formData.has('financialAid');
        data.housing = formData.has('housing');
        data.timestamp = new Date().toISOString();

        console.log('Registration submitted:', data);

        submitBtn.disabled = false;
        submitBtn.textContent = 'Register';

        showModal();
    });

    resetBtn.addEventListener('click', function() {
        if (confirm('Are you sure you want to reset the form? All entered data will be lost.')) {
            form.reset();
            form.querySelectorAll('input, select, textarea').forEach(clearValidation);
        }
    });

    closeModal.addEventListener('click', hideModal);

    successModal.addEventListener('click', function(e) {
        if (e.target === successModal) {
            hideModal();
        }
    });

    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape' && !successModal.classList.contains('hidden')) {
            hideModal();
        }
    });

    document.getElementById('termsLink').addEventListener('click', function(e) {
        e.preventDefault();
        alert('Terms and Conditions:\n\n1. All information provided must be accurate and truthful.\n2. Submission of this form does not guarantee admission.\n3. The college reserves the right to verify all information.\n4. False information may result in cancellation of registration.\n5. By submitting, you consent to the processing of your personal data.');
    });

    document.getElementById('privacyLink').addEventListener('click', function(e) {
        e.preventDefault();
        alert('Privacy Policy:\n\nWe are committed to protecting your personal information. Data collected through this form will be used solely for admission processing and will not be shared with third parties without your consent, except as required by law. You have the right to access, correct, or delete your data at any time.');
    });
});