import React, { useEffect, useMemo, useState } from 'react';
import {
    createMasterDataItem,
    deleteMasterDataItem,
    listAdminMasterData,
    updateMasterDataItem,
} from '../../../services/masterDataService';
import type {
    MasterDataItem,
    MasterDataPayload,
    MasterDataType,
} from '../../../types/masterData';
import styles from './AdminMasterDataPage.module.css';

const MASTER_DATA_TYPES: Array<{ value: MasterDataType; label: string }> = [
    { value: 'campaign_category', label: 'Campaign categories' },
    { value: 'activity_category', label: 'Activity categories' },
    { value: 'region', label: 'Regions' },
    { value: 'severity_level', label: 'Severity levels' },
];

const createEmptyForm = (type: MasterDataType): MasterDataPayload => ({
    type,
    code: '',
    name: '',
    is_active: true,
    sort_order: 0,
});

const AdminMasterDataPage: React.FC = () => {
    const [items, setItems] = useState<MasterDataItem[]>([]);
    const [selectedType, setSelectedType] =
        useState<MasterDataType>('campaign_category');
    const [form, setForm] = useState<MasterDataPayload>(
        createEmptyForm('campaign_category')
    );
    const [editingId, setEditingId] = useState<string | number | null>(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [notice, setNotice] = useState<string | null>(null);

    const loadItems = async () => {
        try {
            setLoading(true);
            setError(null);
            const data = await listAdminMasterData();
            setItems(data);
        } catch (loadError) {
            console.error('Failed to load admin master data:', loadError);
            setError('Failed to load master data.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        void loadItems();
    }, []);

    const filteredItems = useMemo(
        () => items.filter((item) => item.type === selectedType),
        [items, selectedType]
    );

    const handleTypeChange = (type: MasterDataType) => {
        setSelectedType(type);
        setEditingId(null);
        setForm(createEmptyForm(type));
        setNotice(null);
        setError(null);
    };

    const handleEdit = (item: MasterDataItem) => {
        if (item.id === undefined) {
            setError('Cannot edit an item without an id.');
            return;
        }

        setEditingId(item.id);
        setForm({
            type: item.type,
            code: item.code,
            name: item.name,
            is_active: item.is_active,
            sort_order: item.sort_order,
        });
        setNotice(null);
    };

    const resetForm = () => {
        setEditingId(null);
        setForm(createEmptyForm(selectedType));
    };

    const handleSubmit = async (event: React.FormEvent) => {
        event.preventDefault();
        setSaving(true);
        setError(null);
        setNotice(null);

        try {
            if (editingId !== null) {
                const updatedItem = await updateMasterDataItem(editingId, form);
                setItems((currentItems) =>
                    currentItems.map((item) =>
                        item.id === updatedItem.id ? updatedItem : item
                    )
                );
                setNotice('Master data item updated.');
            } else {
                const createdItem = await createMasterDataItem(form);
                setItems((currentItems) => [...currentItems, createdItem]);
                setNotice('Master data item created.');
            }
            resetForm();
        } catch (saveError) {
            console.error('Failed to save master data item:', saveError);
            setError('Failed to save master data item.');
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (item: MasterDataItem) => {
        if (item.id === undefined) {
            setError('Cannot delete an item without an id.');
            return;
        }

        if (!window.confirm(`Delete ${item.name}?`)) return;

        try {
            await deleteMasterDataItem(item.id);
            setItems((currentItems) =>
                currentItems.filter((currentItem) => currentItem.id !== item.id)
            );
            setNotice('Master data item deleted.');
        } catch (deleteError) {
            console.error('Failed to delete master data item:', deleteError);
            setError('Failed to delete master data item.');
        }
    };

    return (
        <div className={styles.page}>
            <header className={styles.header}>
                <div>
                    <span className={styles.eyebrow}>Campaign service</span>
                    <h1>Master Data</h1>
                    <p>
                        Manage campaign categories, activity categories,
                        regions, and severity levels.
                    </p>
                </div>
            </header>

            <div className={styles.tabs}>
                {MASTER_DATA_TYPES.map((type) => (
                    <button
                        key={type.value}
                        type="button"
                        className={
                            type.value === selectedType
                                ? styles.activeTab
                                : styles.tab
                        }
                        onClick={() => handleTypeChange(type.value)}
                    >
                        {type.label}
                    </button>
                ))}
            </div>

            {notice && <div className={styles.notice}>{notice}</div>}
            {error && <div className={styles.error}>{error}</div>}

            <section className={styles.card}>
                <form className={styles.form} onSubmit={handleSubmit}>
                    <input
                        value={form.code}
                        onChange={(event) =>
                            setForm((current) => ({
                                ...current,
                                code: event.target.value,
                            }))
                        }
                        placeholder="Code"
                        required
                        disabled={editingId !== null}
                    />
                    <input
                        value={form.name}
                        onChange={(event) =>
                            setForm((current) => ({
                                ...current,
                                name: event.target.value,
                            }))
                        }
                        placeholder="Name"
                        required
                    />
                    <input
                        type="number"
                        value={form.sort_order}
                        onChange={(event) =>
                            setForm((current) => ({
                                ...current,
                                sort_order: Number(event.target.value),
                            }))
                        }
                        placeholder="Sort order"
                    />
                    <label className={styles.checkboxLabel}>
                        <input
                            type="checkbox"
                            checked={form.is_active}
                            onChange={(event) =>
                                setForm((current) => ({
                                    ...current,
                                    is_active: event.target.checked,
                                }))
                            }
                        />
                        Active
                    </label>
                    <button
                        type="submit"
                        
                        disabled={saving}
                    >
                        {saving
                            ? 'Saving...'
                            : editingId !== null
                              ? 'Update'
                              : 'Create'}
                    </button>
                    {editingId !== null && (
                        <button
                            type="button"
                            className={styles.secondaryButton}
                            onClick={resetForm}
                        >
                            Cancel edit
                        </button>
                    )}
                </form>
            </section>

            <section className={styles.card}>
                {loading ? (
                    <p>Loading master data...</p>
                ) : filteredItems.length === 0 ? (
                    <p>No items for this type.</p>
                ) : (
                    <table className={styles.table}>
                        <thead>
                            <tr>
                                <th>Code</th>
                                <th>Name</th>
                                <th>Sort</th>
                                <th>Status</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredItems.map((item) => (
                                <tr key={`${item.type}-${item.code}`}>
                                    <td>{item.code}</td>
                                    <td>{item.name}</td>
                                    <td>{item.sort_order}</td>
                                    <td>
                                        {item.is_active ? 'Active' : 'Inactive'}
                                    </td>
                                    <td className={styles.actions}>
                                        <button
                                            type="button"
                                            onClick={() => handleEdit(item)}
                                        >
                                            Edit
                                        </button>
                                        <button
                                            type="button"
                                            className={styles.dangerButton}
                                            onClick={() =>
                                                void handleDelete(item)
                                            }
                                        >
                                            Delete
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </section>
        </div>
    );
};

export default AdminMasterDataPage;
