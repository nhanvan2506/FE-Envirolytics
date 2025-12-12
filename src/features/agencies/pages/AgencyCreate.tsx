import React, { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import styles from './AgencyCreate.module.css';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';

interface AgencyFormData {
  name: string;
  type: string;
  description: string;
  phone: string;
  email: string;
  location: string;
  logo?: File | null;
}

const AgencyCreate: React.FC = () => {
  const navigate = useNavigate();
  const [form, setForm] = useState<AgencyFormData>({
    name: '',
    type: 'Emergency Agency',
    description: '',
    phone: '',
    email: '',
    location: 'Ho Chi Minh City',
    logo: null,
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const countryCodes = [
    { code: '+84', label: 'VN', flag: '🇻🇳' },
    { code: '+1', label: 'US', flag: '🇺🇸' },
    { code: '+44', label: 'UK', flag: '🇬🇧' },
    { code: '+81', label: 'JP', flag: '🇯🇵' },
  ];
  const [phoneCode, setPhoneCode] = useState<string>('+84');

  const handleChange = (field: keyof AgencyFormData, value: string | File | null) => {
    setForm((p) => ({ ...p, [field]: value }));
    if (errors[field as string]) {
      setErrors((e) => {
        const copy = { ...e };
        delete copy[field as string];
        return copy;
      });
    }
  };

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0] || null;
    handleChange('logo', f);
    if (f) {
      const reader = new FileReader();
      reader.onload = () => setLogoPreview(String(reader.result || ''));
      reader.readAsDataURL(f);
    } else {
      setLogoPreview(null);
    }
  };

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const openFileDialog = () => {
    fileInputRef.current?.click();
  };

  const handleRemoveLogo = () => {
    handleChange('logo', null);
    setLogoPreview(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const f = e.dataTransfer.files?.[0] || null;
    if (f) {
      handleChange('logo', f);
      const reader = new FileReader();
      reader.onload = () => setLogoPreview(String(reader.result || ''));
      reader.readAsDataURL(f);
    }
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
  };

  const validate = () => {
    const errs: Record<string, string> = {};
    if (!form.name.trim()) errs.name = 'Agency name is required';
    if (!form.description.trim()) errs.description = 'Description is required';
    if (!form.phone.trim()) errs.phone = 'Phone is required';
    if (!form.email.trim()) errs.email = 'Email is required';
    // phone format validation per country
    if (form.phone.trim()) {
      const phoneDigits = form.phone.replace(/\D/g, '');
      const validators: Record<string, { regex: RegExp; msg: string }> = {
        '+84': { regex: /^\d{8,10}$/, msg: 'VN phone should be 8-10 digits' },
        '+1': { regex: /^\d{10}$/, msg: 'US phone should be 10 digits' },
        '+44': { regex: /^\d{10,11}$/, msg: 'UK phone should be 10-11 digits' },
        '+81': { regex: /^\d{10,11}$/, msg: 'JP phone should be 10-11 digits' },
      };
      const v = validators[phoneCode];
      if (v && !v.regex.test(phoneDigits)) {
        errs.phone = v.msg;
      }
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setSubmitting(true);
    try {
      // TODO: replace with API call
      const fullPhone = `${phoneCode} ${form.phone}`.trim();
      console.log('Create Agency', {
        ...form,
        phone: fullPhone,
        logo: form.logo ? { name: form.logo.name, size: form.logo.size } : null,
      });
      await new Promise((r) => setTimeout(r, 800));
      navigate('/agencies');
    } catch (err) {
      console.error(err);
      setErrors({ submit: 'Failed to create agency' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <button className={styles.backBtn} onClick={() => navigate('/agencies')}>
          <ArrowBackIcon sx={{ fontSize: 20 }} />
          <span>Back</span>
        </button>
        <h1>Create New Agency</h1>
      </div>

      <div className={styles.card}>
        <form onSubmit={onSubmit} className={styles.form}>
          <div className={styles.formGroup}>
            <label className={styles.label}>
              Agency Name <span className={styles.required}>*</span>
            </label>
            <input
              className={`${styles.textInput} ${errors.name ? styles.inputError : ''}`}
              value={form.name}
              onChange={(e) => handleChange('name', e.target.value)}
            />
            {errors.name && <div className={styles.error}>{errors.name}</div>}
          </div>

          <div className={styles.formGroup}>
            <label className={styles.label}>Type</label>
            <select className={styles.selectInput} value={form.type} onChange={(e) => handleChange('type', e.target.value)}>
              <option>Emergency Agency</option>
              <option>Monitoring Agency</option>
              <option>Support Agency</option>
            </select>
          </div>

          <div className={styles.formGroup}>
            <label className={styles.label}>
              Description <span className={styles.required}>*</span>
            </label>
            <textarea
              className={`${styles.textArea} ${errors.description ? styles.inputError : ''}`}
              rows={4}
              value={form.description}
              onChange={(e) => handleChange('description', e.target.value)}
            />
            {errors.description && <div className={styles.error}>{errors.description}</div>}
          </div>

          <div className={styles.row}>
            <div className={styles.formGroupSmall}>
              <label className={styles.label}>
                Phone <span className={styles.required}>*</span>
              </label>

              <div className={styles.phoneInputGroup}>
                <select
                  className={styles.phoneCodeSelect}
                  value={phoneCode}
                  onChange={(e) => setPhoneCode(e.target.value)}
                >
                  {countryCodes.map((c) => (
                      <option key={c.code} value={c.code}>
                        {`${c.flag} ${c.code} ${c.label}`}
                      </option>
                    ))}
                </select>

                <div className={styles.phoneDivider} />

                <input
                  className={`${styles.phoneNumberInput} ${errors.phone ? styles.inputError : ''}`}
                  value={form.phone}
                  onChange={(e) => handleChange('phone', e.target.value)}
                  placeholder="901234567"
                />
              </div>

              {errors.phone && <div className={styles.error}>{errors.phone}</div>}
            </div>

            <div className={styles.formGroupSmall}>
              <label className={styles.label}>
                Email <span className={styles.required}>*</span>
              </label>
              <input className={`${styles.textInput} ${errors.email ? styles.inputError : ''}`} value={form.email} onChange={(e) => handleChange('email', e.target.value)} />
              {errors.email && <div className={styles.error}>{errors.email}</div>}
            </div>
          </div>

          <div className={styles.formGroup}>
            <label className={styles.label}>Location</label>
            <select className={styles.selectInput} value={form.location} onChange={(e) => handleChange('location', e.target.value)}>
              <option>Ho Chi Minh City</option>
              <option>Hanoi</option>
              <option>Da Nang</option>
            </select>
          </div>

          <div className={styles.formGroup}>
            <label>Logo</label>

            <div
              className={styles.uploadZone}
              onClick={openFileDialog}
              onDrop={handleDrop}
              onDragOver={handleDragOver}
              role="button"
              tabIndex={0}
            >
              {!logoPreview ? (
                <div className={styles.uploadContent}>
                  <CloudUploadIcon className={styles.uploadIcon} />
                  <div className={styles.uploadText}>Click to upload logo</div>
                  <div className={styles.uploadHint}>SVG, PNG, JPG (max 2MB)</div>
                </div>
              ) : (
                <div className={styles.previewWrap}>
                  <img src={logoPreview} alt="logo preview" className={styles.logoPreview} />
                  <div className={styles.previewActions}>
                    <button type="button" className={styles.changeBtn} onClick={openFileDialog}>
                      Change
                    </button>
                    <button type="button" className={styles.removeBtn} onClick={handleRemoveLogo}>
                      Remove
                    </button>
                  </div>
                </div>
              )}

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFile}
                className={styles.hiddenFileInput}
              />
            </div>
          </div>

          {errors.submit && <div className={styles.error}>{errors.submit}</div>}

          <div className={styles.actions}>
            <button type="button" className={styles.cancelBtn} onClick={() => navigate('/agencies')} disabled={submitting}>
              Cancel
            </button>
            <button type="submit" className={styles.saveBtn} disabled={submitting}>
              {submitting ? 'Saving...' : 'Create Agency'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AgencyCreate;
