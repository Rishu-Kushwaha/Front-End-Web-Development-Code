const form = document.getElementById('registrationForm');
const progressBar = document.getElementById('progressBar');
const progressText = document.getElementById('progressText');
const draftStatus = document.getElementById('draftStatus');
const ageDisplay = document.getElementById('ageDisplay');
const successMessage = document.getElementById('successMessage');
const previewDialog = document.getElementById('previewDialog');
const previewContent = document.getElementById('previewContent');
const sameAddress = document.getElementById('sameAddress');
const temporaryAddress = document.getElementById('temporaryAddress');
const permanentAddress = document.getElementById('permanentAddress');
let registrationDateSelectedByUser = false;

const DRAFT_KEY = 'studentRegistrationDraft-v1';
const RECORDS_KEY = 'studentRegistrations-v1';

const TEXT_FIELD_IDS = [
    'studentName', 'dob', 'aadhar', 'bloodGroup', 'religion', 'caste',
    'fatherName', 'fatherAadhar', 'motherName', 'motherAadhar',
    'fatherOccupation', 'motherOccupation', 'fatherMobile', 'motherMobile',
    'permanentAddress', 'temporaryAddress', 'email', 'alternateMobile',
    'lastSchool', 'reasonLeaving', 'siblingMaleCount', 'siblingFemaleCount',
    'registrationDate', 'parentSignature'
];

const GROUP_NAMES = ['gender', 'numSiblings', 'siblingClass', 'admissionClass'];
const SINGLE_CHOICE_GROUPS = ['numSiblings', 'admissionClass'];
const NAME_PATTERN = /^[A-Za-z][A-Za-z\s'.-]{2,}$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const MOBILE_PATTERN = /^[6-9]\d{9}$/;

const CLASS_AGE_RANGES = {
    'Nursery': [2, 6], 'K.G.': [3, 7], 'Prep': [4, 8],
    '1': [5, 9], '2': [6, 10], '3': [7, 11], '4': [8, 12], '5': [9, 13],
    '6': [10, 14], '7': [11, 15], '8': [12, 16], '9': [13, 17],
    '10': [14, 18], '11': [15, 19], '12': [16, 20]
};

const $ = (id) => document.getElementById(id);
const valueOf = (id) => $(id).value.trim();
const digitsOf = (id) => valueOf(id).replace(/\D/g, '');
const checkedValues = (name) => [...document.querySelectorAll(`input[name="${name}"]:checked`)].map((el) => el.value);
const radioValue = (name) => document.querySelector(`input[name="${name}"]:checked`)?.value || '';

function debounce(fn, delay) {
    let timer;
    return (...args) => {
        clearTimeout(timer);
        timer = setTimeout(() => fn(...args), delay);
    };
}

function formatAadhar(raw) {
    return raw.replace(/\D/g, '').slice(0, 12).replace(/(\d{4})(?=\d)/g, '$1 ');
}

function maskAadhar(raw) {
    const digits = raw.replace(/\D/g, '');
    return digits.length === 12 ? `XXXX XXXX ${digits.slice(-4)}` : raw;
}

function ensureErrorSpan(host) {
    let span = host.querySelector(':scope > .error-msg');
    if (!span) {
        span = document.createElement('small');
        span.className = 'error-msg';
        span.setAttribute('role', 'alert');
        host.appendChild(span);
    }
    return span;
}

function setValidity(control, groupContainer, message) {
    const host = groupContainer || control.parentElement;
    ensureErrorSpan(host).textContent = message;
    const target = groupContainer || control;
    target.classList.toggle('field-error', Boolean(message));
    if (!groupContainer) target.classList.toggle('field-valid', !message && control.value.trim() !== '');
    target.setAttribute('aria-invalid', message ? 'true' : 'false');
    return !message;
}

function getAge(dateValue) {
    if (!dateValue) return null;
    const dob = new Date(`${dateValue}T00:00:00`);
    if (Number.isNaN(dob.getTime()) || dob > new Date()) return null;
    const now = new Date();
    let years = now.getFullYear() - dob.getFullYear();
    let months = now.getMonth() - dob.getMonth();
    if (now.getDate() < dob.getDate()) months -= 1;
    if (months < 0) { years -= 1; months += 12; }
    return { years, months };
}

function updateAgeDisplay() {
    const age = getAge($('dob').value);
    ageDisplay.textContent = age ? `Age: ${age.years} year(s) ${age.months} month(s)` : '';
    return age;
}

function siblingCount() {
    return Number(checkedValues('numSiblings')[0]) || 0;
}

function updateSiblingFields() {
    const count = checkedValues('numSiblings').length ? Number(checkedValues('numSiblings')[0]) : 0;
    const container = $('siblingsNamesContainer');
    container.replaceChildren();
    for (let i = 0; i < count; i++) {
        const input = document.createElement('input');
        input.type = 'text';
        input.className = 'sibling-name-input';
        input.placeholder = `Enter Sibling ${i + 1} Name`;
        input.style.marginBottom = '8px';
        container.appendChild(input);
    }
    // limit class checkboxes
    enforceSiblingClassLimit();
}

function enforceSiblingClassLimit() {
    const count = checkedValues('numSiblings').length ? Number(checkedValues('numSiblings')[0]) : 0;
    const checked = document.querySelectorAll('input[name="siblingClass"]:checked');
    if (count && checked.length > count) {
        // uncheck extras
        let extra = checked.length - count;
        for (let i = checked.length - 1; i >= 0 && extra > 0; i--) {
            checked[i].checked = false;
            extra--;
        }
    }
}
function nameError(id, required) {
    const value = valueOf(id);
    if (!value) return required ? 'This field is required.' : '';
    return NAME_PATTERN.test(value) ? '' : 'Enter a valid name (letters only, minimum 3 characters).';
}

function aadharError(id) {
    const digits = digitsOf(id);
    const required = id === 'aadhar';
    if (!digits) return required ? 'Aadhar number is required.' : '';
    if (digits.length !== 12) return 'Aadhar must be exactly 12 digits.';
    if (!/^[2-9]/.test(digits)) return 'Aadhar cannot start with 0 or 1.';
    const others = ['aadhar', 'fatherAadhar', 'motherAadhar'].filter((other) => other !== id && digitsOf(other) === digits);
    if (others.length) return 'This Aadhar number is already entered for another family member.';
    return '';
}

function validateField(control) {
    const id = control.id;
    const name = control.name;
    let message = '';

    if (['gender'].includes(name)) {
        message = radioValue(name) ? '' : 'Please select a value.';
        return setValidity(control, control.closest('.radio-group'), message);
    }
    if (['admissionClass'].includes(name)) {
        message = checkedValues(name).length === 1 ? '' : 'Please select exactly one class for admission.';
        return setValidity(control, control.closest('.checkbox-group'), message);
    }
    if (['numSiblings', 'siblingClass'].includes(name)) {
        const container = control.closest('.radio-group, .checkbox-group');
        return setValidity(control, container, '');
    }

    switch (id) {
        case 'studentName':
        case 'fatherName':
        case 'motherName':
            message = nameError(id, true);
            break;
        case 'dob': {
            const age = getAge(control.value);
            if (!control.value) message = 'Date of birth is required.';
            else if (new Date(`${control.value}T00:00:00`) > new Date()) message = 'Date of birth cannot be in the future.';
            else if (!age || age.years < 2 || age.years > 25) message = 'Student age should be between 2 and 25 years.';
            break;
        }
        case 'aadhar':
        case 'fatherAadhar':
        case 'motherAadhar':
            message = aadharError(id);
            break;
        case 'bloodGroup':
        case 'religion':
        case 'caste':
            message = control.value ? '' : 'Please select an option.';
            break;
        case 'fatherMobile':
        case 'motherMobile':
        case 'alternateMobile':
            message = control.value.trim() && !MOBILE_PATTERN.test(digitsOf(id)) ? 'Enter a valid 10-digit mobile number.' : '';
            break;
        case 'email':
            message = control.value.trim() && !EMAIL_PATTERN.test(control.value.trim()) ? 'Enter a valid email address.' : '';
            break;
        case 'permanentAddress':
        case 'temporaryAddress':
            message = control.value.trim() && control.value.trim().length < 10 ? 'Please enter a complete address (minimum 10 characters).' : '';
            break;
        case 'registrationDate':
            if (!control.value) message = 'Registration date is required.';
            else if (new Date(`${control.value}T00:00:00`) > new Date()) message = 'Registration date cannot be in the future.';
            break;
        default:
            message = '';
    }
    return setValidity(control, null, message);
}

function validateAll() {
    let firstInvalid = null;
    const controls = form.querySelectorAll('input:not([type="submit"]):not([type="button"]), select, textarea');
    controls.forEach((control) => {
        if (control.disabled || control.id === 'sameAddress') return;
        const valid = validateField(control);
        if (!valid && !firstInvalid) {
            firstInvalid = control.type === 'radio' || control.type === 'checkbox'
                ? control.closest('.radio-group, .checkbox-group') || control
                : control;
        }
    });
    if (firstInvalid) {
        const focusTarget = firstInvalid.matches('input, select, textarea')
            ? firstInvalid
            : firstInvalid.querySelector('input, select, textarea');
        focusTarget?.focus();
        firstInvalid.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    updateProgress();
    return !firstInvalid;
}

function isCoreFilled() {
    const textFilled = ['studentName', 'dob', 'aadhar', 'bloodGroup', 'religion', 'caste', 'fatherName', 'motherName', 'registrationDate']
        .every((id) => valueOf(id) !== '');
    return textFilled && radioValue('gender') !== '' && checkedValues('admissionClass').length === 1;
}

function updateProgress() {
    let filled = 0;
    let total = 0;

    // Har text/select/textarea field = 1 count, taaki jo bhi field
    // bhara jaye us hisaab se progress badhe.
    TEXT_FIELD_IDS.forEach((id) => {
        const field = $(id);
        if (!field) return;
        // Sibling name fields numSiblings select karne se pehle disabled rehte
        // hain; disabled field ko total mein mat gino.
        // Lekin temporaryAddress 'sameAddress' se disabled hota hai — wo
        // permanentAddress ke barabar mana jayega, isliye use total mein rakho.
        if (field.disabled && id !== 'temporaryAddress') return;
        total += 1;
        if (id === 'temporaryAddress' && sameAddress.checked) {
            if (valueOf('permanentAddress') !== '') filled += 1;
        } else if (valueOf(id) !== '') {
            filled += 1;
        }
    });

    // Har radio/checkbox group = 1 field (gender, admissionClass, aadi).
    // Group mein koi bhi ek option select ho to wo field filled mana jayega.
    GROUP_NAMES.forEach((name) => {
        total += 1;
        if (checkedValues(name).length > 0) filled += 1;
    });

    const percent = total ? Math.round((filled / total) * 100) : 0;
    progressBar.style.width = `${percent}%`;
    progressBar.setAttribute('aria-valuenow', percent);
    progressText.textContent = `${percent}% complete (${filled}/${total} fields)`;
}

function collectDraft() {
    const draft = { fields: {}, groups: {}, sameAddress: sameAddress.checked, registrationDateSelectedByUser };
    TEXT_FIELD_IDS.forEach((id) => { draft.fields[id] = $(id).value; });
    GROUP_NAMES.forEach((name) => { draft.groups[name] = checkedValues(name); });
    return draft;
}

const saveDraft = debounce(() => {
    try {
        localStorage.setItem(DRAFT_KEY, JSON.stringify(collectDraft()));
        const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        draftStatus.textContent = `Draft saved • ${time}`;
    } catch {
        draftStatus.textContent = '';
    }
}, 400);

function restoreDraft() {
    try {
        const raw = localStorage.getItem(DRAFT_KEY);
        if (!raw) return false;
        const draft = JSON.parse(raw);
        Object.entries(draft.fields || {}).forEach(([id, value]) => {
            if (id === 'registrationDate' && !draft.registrationDateSelectedByUser) return;
            if ($(id)) $(id).value = value;
        });
        registrationDateSelectedByUser = Boolean(draft.registrationDateSelectedByUser);
        Object.entries(draft.groups || {}).forEach(([name, values]) => {
            document.querySelectorAll(`input[name="${name}"]`).forEach((el) => {
                el.checked = Array.isArray(values) && values.includes(el.value);
            });
        });
        sameAddress.checked = Boolean(draft.sameAddress);
        return true;
    } catch {
        return false;
    }
}

function clearDraft() {
    localStorage.removeItem(DRAFT_KEY);
    draftStatus.textContent = '';
}

function syncTemporaryAddress() {
    temporaryAddress.disabled = sameAddress.checked;
    if (sameAddress.checked) temporaryAddress.value = permanentAddress.value;
}

function getRecords() {
    try {
        return JSON.parse(localStorage.getItem(RECORDS_KEY)) || [];
    } catch {
        return [];
    }
}

function hasRegisteredAadhar(digits) {
    return getRecords().some((record) => record.aadhar === digits);
}

function collectData() {
    const age = getAge($('dob').value);
    const admissionClass = checkedValues('admissionClass')[0] || '';
    const record = {
        studentName: valueOf('studentName'),
        dob: valueOf('dob'),
        age: age ? `${age.years} year(s) ${age.months} month(s)` : '',
        aadhar: digitsOf('aadhar'),
        bloodGroup: valueOf('bloodGroup'),
        religion: valueOf('religion'),
        caste: valueOf('caste'),
        gender: radioValue('gender'),
        fatherName: valueOf('fatherName'),
        fatherAadhar: digitsOf('fatherAadhar'),
        fatherOccupation: valueOf('fatherOccupation'),
        fatherMobile: valueOf('fatherMobile'),
        motherName: valueOf('motherName'),
        motherAadhar: digitsOf('motherAadhar'),
        motherOccupation: valueOf('motherOccupation'),
        motherMobile: valueOf('motherMobile'),
        permanentAddress: permanentAddress.value.trim(),
        temporaryAddress: temporaryAddress.value.trim(),
        email: valueOf('email'),
        alternateMobile: valueOf('alternateMobile'),
        numSiblings: checkedValues('numSiblings')[0] || '',
        siblingNames: [...document.querySelectorAll('.sibling-name-input')].map((el) => el.value.trim()).filter(Boolean).join(', '),
        siblingMaleCount: valueOf('siblingMaleCount'),
        siblingFemaleCount: valueOf('siblingFemaleCount'),
        siblingClass: checkedValues('siblingClass').join(', '),
        admissionClass,
        lastSchool: valueOf('lastSchool'),
        reasonLeaving: valueOf('reasonLeaving'),
        registrationDate: valueOf('registrationDate'),
        parentSignature: valueOf('parentSignature')
    };

    const labels = {
        studentName: 'Student Name', dob: 'Date of Birth', age: 'Age', aadhar: 'Aadhar Number',
        bloodGroup: 'Blood Group', religion: 'Religion', caste: 'Caste', gender: 'Gender',
        fatherName: "Father's Name", fatherAadhar: "Father's Aadhar", fatherOccupation: "Father's Occupation",
        fatherMobile: "Father's Mobile", motherName: "Mother's Name", motherAadhar: "Mother's Aadhar",
        motherOccupation: "Mother's Occupation", motherMobile: "Mother's Mobile",
        permanentAddress: 'Permanent Address', temporaryAddress: 'Temporary Address',
        email: 'E-Mail', alternateMobile: 'Alternate Mobile',
        numSiblings: 'Number of Siblings', siblingNames: 'Siblings Name',
        siblingMaleCount: 'Male Siblings', siblingFemaleCount: 'Female Siblings', siblingClass: 'Siblings Class',
        admissionClass: 'Class for Admission', lastSchool: 'Last School', reasonLeaving: 'Reason for Leaving',
        registrationDate: 'Registration Date', parentSignature: "Parent's Signature"
    };

    const entries = Object.entries(record)
        .filter(([, value]) => value !== '')
        .map(([key, value]) => ({
            label: labels[key] || key,
            value: key.toLowerCase().includes('aadhar') ? maskAadhar(value) : value
        }));

    const range = CLASS_AGE_RANGES[admissionClass];
    if (range && age && (age.years < range[0] || age.years > range[1])) {
        entries.push({
            label: 'Age-Class Note',
            value: `Age ${age.years} may not match Class ${admissionClass} (usually ${range[0]}-${range[1]} years). Please confirm.`
        });
    }
    return { entries, record };
}

function showPreview() {
    const { entries } = collectData();
    previewContent.replaceChildren();
    const list = document.createElement('dl');
    entries.forEach(({ label, value }) => {
        const term = document.createElement('dt');
        term.textContent = label;
        const desc = document.createElement('dd');
        desc.textContent = value;
        list.append(term, desc);
    });
    previewContent.appendChild(list);
    if (typeof previewDialog.showModal === 'function') previewDialog.showModal();
    else previewDialog.setAttribute('open', '');
}

function finalizeRegistration() {
    const { record } = collectData();
    if (hasRegisteredAadhar(record.aadhar)) {
        const aadharEl = $('aadhar');
        setValidity(aadharEl, null, 'This student is already registered with this Aadhar number.');
        aadharEl.focus();
        aadharEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return false;
    }
    const registrationId = `STU-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`;
    const records = getRecords();
    records.push({ id: registrationId, ...record, submittedAt: new Date().toISOString() });
    localStorage.setItem(RECORDS_KEY, JSON.stringify(records));

    successMessage.replaceChildren();
    const heading = document.createElement('h2');
    heading.textContent = 'Registration Successful';
    const detail = document.createElement('p');
    detail.textContent = `Registration ID: ${registrationId} • Student: ${record.studentName} • Class: ${record.admissionClass}`;
    successMessage.append(heading, detail);
    successMessage.hidden = false;

    resetFormUI(false);
    clearDraft();
    successMessage.focus();
    successMessage.scrollIntoView({ behavior: 'smooth', block: 'center' });
    return true;
}

function setDefaultDates() {
    const today = new Date().toISOString().slice(0, 10);
    $('dob').max = today;
    $('registrationDate').max = today;
}

function resetFormUI(clearSavedDraft = true) {
    form.reset();
    form.querySelectorAll('.error-msg').forEach((el) => { el.textContent = ''; });
    form.querySelectorAll('.field-error, .field-valid').forEach((el) => el.classList.remove('field-error', 'field-valid'));
    form.querySelectorAll('[aria-invalid]').forEach((el) => el.removeAttribute('aria-invalid'));
    successMessage.hidden = true;
    sameAddress.checked = false;
    temporaryAddress.disabled = false;
    ageDisplay.textContent = '';
    registrationDateSelectedByUser = false;
    setDefaultDates();
    updateSiblingFields();
    updateProgress();
    if (clearSavedDraft) clearDraft();
}

function enforceSingleChoice(control) {
    if (!SINGLE_CHOICE_GROUPS.includes(control.name) || !control.checked) return;
    document.querySelectorAll(`input[name="${control.name}"]`).forEach((el) => {
        if (el !== control) el.checked = false;
    });
}

function init() {
    document.querySelectorAll('input[name="siblingClass"], input[name="admissionClass"]').forEach((el) => {
        el.value = el.closest('label').textContent.trim();
    });

    setDefaultDates();
    if (restoreDraft()) draftStatus.textContent = 'Draft restored';
    updateSiblingFields();
    syncTemporaryAddress();
    updateAgeDisplay();
    updateProgress();

    form.addEventListener('input', (event) => {
        const target = event.target;
        if (['aadhar', 'fatherAadhar', 'motherAadhar'].includes(target.id)) {
            target.value = formatAadhar(target.value);
        }
        if (['fatherMobile', 'motherMobile', 'alternateMobile'].includes(target.id)) {
            target.value = target.value.replace(/\D/g, '').slice(0, 10);
        }
        if (target.id === 'permanentAddress' && sameAddress.checked) {
            temporaryAddress.value = permanentAddress.value;
        }
        if (target.id === 'dob') updateAgeDisplay();
        if (target.id === 'registrationDate') registrationDateSelectedByUser = true;
        updateProgress();
        saveDraft();
        if (target.classList.contains('field-error') || target.closest('.field-error')) validateField(target);
    });

    form.addEventListener('change', (event) => {
        const target = event.target;
        enforceSingleChoice(target);
        if (target.name === 'numSiblings') updateSiblingFields();
        if (target.name === 'siblingClass') enforceSiblingClassLimit();
        if (target.id === 'sameAddress') syncTemporaryAddress();
        if (target.id === 'dob') updateAgeDisplay();
        if (target.id === 'registrationDate') registrationDateSelectedByUser = true;
        if (target.matches('input, select, textarea')) validateField(target);
        updateProgress();
        saveDraft();
    });

    form.addEventListener('focusout', (event) => {
        if (event.target.matches('input, select, textarea') && event.target.id !== 'sameAddress') {
            validateField(event.target);
        }
    });

    form.addEventListener('submit', (event) => {
        event.preventDefault();
        successMessage.hidden = true;
        if (!validateAll()) return;
        showPreview();
    });

    $('previewBtn').addEventListener('click', () => {
        if (validateAll()) showPreview();
    });

    $('closePreviewBtn').addEventListener('click', () => previewDialog.close());

    $('printPreviewBtn').addEventListener('click', () => window.print());

    $('confirmRegisterBtn').addEventListener('click', () => {
        previewDialog.close();
        finalizeRegistration();
    });

    $('resetBtn').addEventListener('click', () => {
        const dirty = Object.values(collectDraft().fields).some((value) => value !== '')
            || Object.values(collectDraft().groups).some((values) => values.length > 0);
        if (dirty && !confirm('Are you sure you want to clear all filled details because this cannot be undone.')) return;
        resetFormUI(true);
        $('studentName').focus();
    });
}

init();