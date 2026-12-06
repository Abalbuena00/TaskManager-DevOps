
const { validarTitulo } = require('../src/validaciones');

describe('Validación de títulos', () => {

    test('Elimina los espacios al inicio y al final', () => {
        expect(validarTitulo('  Configurar Docker  '))
            .toBe('Configurar Docker');
    });

    test('Rechaza un título vacío', () => {
        expect(validarTitulo('')).toBe('');
    });

    test('Rechaza un título compuesto por espacios', () => {
        expect(validarTitulo('   ')).toBe('');
    });

    test('Rechaza un título no definido', () => {
        expect(validarTitulo(undefined)).toBe('');
    });

    test('Rechaza un título numérico', () => {
        expect(validarTitulo(123)).toBe('');
    });

});
