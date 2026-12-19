const FORM_SCHEMA = {
    CHECK_IN: {
        quantityKeys: [
            'unloadingPackSmall',
            'unloadingFgSmall',
            'bulkSemiFgSmall',
            'unloadingPackLarge',
            'unloadingFgLarge',
            'unloadingFgPallet',
            'bulkSemiFgIbcPallet'
        ],
        optionalQuantityKeys: ['unloadingFgPallet'],
        answers: {
            linkSubmissionTiming: ['Truk datang tepat waktu (± 5 menit dari standar)'],
            vehicleArrivalTiming: ['On Time'],
            remainingGoods: ['Terbawa Semua']
        }
    },
    CHECK_OUT: {
        quantityKeys: [
            'loadingPackEmptySmall',
            'loadingFgSmall',
            'bulkEmptySmall',
            'loadingPackEmptyLarge',
            'loadingFgLarge',
            'loadingFgPallet',
            'bulkEmptyLargeIbc',
            'remainingPackaging',
            'remainingBb',
            'remainingFg'
        ],
        optionalQuantityKeys: ['loadingFgPallet', 'remainingPackaging', 'remainingBb', 'remainingFg'],
        answers: {
            vehicleArrivalTiming: ['YA'],
            vehicleDepartureTiming: ['YA'],
            routeOrder: ['YA, tidak ada perubahan'],
            remainingGoods: ['Terbawa Semua']
        }
    }
};

function isRecord(value) {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function normalizeMilkrunFormData(eventType, formData) {
    if (formData === undefined || formData === null) {
        return { success: true, data: null };
    }

    const schema = FORM_SCHEMA[eventType];
    if (!schema || !isRecord(formData)) {
        return { success: false, message: 'Data form milkrun tidak valid.' };
    }

    if (!isRecord(formData.quantities) || !isRecord(formData.answers)) {
        return { success: false, message: 'Jumlah troli dan jawaban form wajib diisi.' };
    }

    const optionalQuantityKeys = schema.optionalQuantityKeys || [];
    const quantities = {};
    for (const key of schema.quantityKeys) {
        if (optionalQuantityKeys.includes(key) && !Object.prototype.hasOwnProperty.call(formData.quantities, key)) {
            quantities[key] = null;
            continue;
        }
        const rawValue = formData.quantities[key];
        const quantity = Number(rawValue);
        const validType = typeof rawValue === 'number' || typeof rawValue === 'string';
        if (!validType || String(rawValue).trim() === '' || !Number.isInteger(quantity) || quantity < 0 || quantity > 10) {
            return { success: false, message: 'Jumlah setiap kategori troli harus berupa angka 0 sampai 10.' };
        }
        quantities[key] = quantity;
    }

    const answers = {};
    for (const [key, choices] of Object.entries(schema.answers)) {
        const answer = formData.answers[key];
        if (!isRecord(answer)) {
            return { success: false, message: 'Semua pertanyaan wajib dijawab.' };
        }

        const choice = typeof answer.choice === 'string' ? answer.choice.trim() : '';
        if (answer.otherText !== undefined && answer.otherText !== null && typeof answer.otherText !== 'string') {
            return { success: false, message: 'Keterangan jawaban form tidak valid.' };
        }
        const otherText = (answer.otherText || '').trim();
        if (choice !== 'OTHER' && !choices.includes(choice)) {
            return { success: false, message: 'Pilihan jawaban form tidak valid.' };
        }
        if (choice === 'OTHER' && !otherText) {
            return { success: false, message: 'Isi keterangan untuk jawaban Yang lain.' };
        }
        if (otherText.length > 500) {
            return { success: false, message: 'Keterangan jawaban maksimal 500 karakter.' };
        }

        answers[key] = { choice, otherText: choice === 'OTHER' ? otherText : '' };
    }

    return { success: true, data: { quantities, answers } };
}

module.exports = { normalizeMilkrunFormData };
