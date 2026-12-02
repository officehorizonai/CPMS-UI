import React from 'react'

const styles: Record<string, React.CSSProperties> = {
    // ── modal ──────────────────────────────────────────────────────────────────
    modalTitle: {
        fontSize: 16,
        fontWeight: 600,
        color: '#1a1a2e'
    },
    modalBody: {
        padding: '8px 8px 8px',
        maxHeight: '70vh',
        overflowY: 'auto'
    },

    // ── year section ───────────────────────────────────────────────────────────
    sectionBox: {
        marginBottom: 12,
        padding: '8px 8px',
        background: '#fafafa',
        borderRadius: 8,
        border: '1px solid #f0f0f0'
    },

    // ── shared label ──────────────────────────────────────────────────────────
    label: {
        fontSize: 13,
        fontWeight: 500,
        color: '#595959'
    },

    // ── card grid ─────────────────────────────────────────────────────────────
    // two-column on md+, single-column on xs (CSS auto-fill)
    cardGrid: {
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))',
        gap: 16,
        marginBottom: 16
    },

    // ── package card ──────────────────────────────────────────────────────────
    card: {
        position: 'relative',
        padding: '16px 16px 4px',
        background: '#ffffff',
        border: '1px solid #e8e8e8',
        borderRadius: 10,
        boxShadow: '0 1px 4px rgba(0,0,0,0.06)'
    },
    cardHeader: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 12
    },
    cardTitle: {
        fontSize: 12,
        fontWeight: 600,
        color: '#8c8c8c',
        textTransform: 'uppercase',
        letterSpacing: '0.6px'
    },
    removeBtn: {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: 24,
        height: 24,
        padding: 0,
        border: 'none',
        background: 'transparent',
        cursor: 'pointer',
        borderRadius: 4,
        color: '#ff4d4f',
        fontSize: 16,
        transition: 'background 0.15s'
    },

    // ── add button ────────────────────────────────────────────────────────────
    addBtn: {
        width: '100%',
        height: 40,
        borderRadius: 8,
        color: '#595959',
        borderColor: '#d9d9d9',
        marginBottom: 8
    },

    // ── footer ────────────────────────────────────────────────────────────────
    footer: {
        display: 'flex',
        justifyContent: 'flex-end',
        alignItems: 'center',
        padding: '12px 0 0',
    },

    footerBtnSecondary: {
        borderRadius: 6,
        color: '#595959',
        borderColor: '#d9d9d9'
    },
    footerBtnOutline: {
        borderRadius: 6,
        color: '#1677ff',
        borderColor: '#1677ff'
    },
    footerBtnPrimary: {
        borderRadius: 6,
        minWidth: 80
    }
}

export default styles
