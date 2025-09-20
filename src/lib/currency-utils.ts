
export const parsePlayerCurrency = (value: string | number | undefined): number => {
    if (value === undefined || value === null) return 0;
    // If the value is already a number, return it directly.
    if (typeof value === 'number') return value;
    if (typeof value !== 'string') return 0;

    const cleanedValue = value.replace(/€|R\$|\$|\./g, '').replace(',', '.').trim();
    if (cleanedValue === '' || cleanedValue === '-') {
        return 0;
    }
    
    const lastChar = cleanedValue.slice(-1).toUpperCase();
    if (lastChar === 'M' || lastChar === 'K') {
        const numberPart = parseFloat(cleanedValue.slice(0, -1));
        if (isNaN(numberPart)) return 0;

        if (lastChar === 'M') {
            return numberPart * 1000000;
        }
        if (lastChar === 'K') {
            return numberPart * 1000;
        }
    }

    const finalNumber = parseFloat(cleanedValue);
    return isNaN(finalNumber) ? 0 : finalNumber;
};
