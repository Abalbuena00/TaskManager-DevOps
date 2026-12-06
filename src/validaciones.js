function validarTitulo(titulo) {
    if (typeof titulo !== 'string') {
        return '';
    }

    return titulo.trim();
}

module.exports = { validarTitulo };