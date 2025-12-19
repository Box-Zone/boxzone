// js/utils/dom.js - UTILITÁRIOS DOM
const DOMCache = new Map();

function $(selector, root = document) {
    const key = root === document ? selector : `${selector}-${root.id}`;
    if (!DOMCache.has(key)) {
        DOMCache.set(key, root.querySelector(selector));
    }
    return DOMCache.get(key);
}

function $$(selector, root = document) {
    return root.querySelectorAll(selector);
}