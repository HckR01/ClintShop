import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { 
  FiSettings, FiSave, FiUpload, FiDatabase, FiRefreshCw, FiImage, FiGrid, FiSun, FiMoon, FiTrash2 
} from 'react-icons/fi';
import { useApp } from '../../context/AppContext';

const Settings = () => {
  const { settings, updateSettings, backupData, restoreData, resetDataToZero, triggerToast } = useApp();
  const [logoPreview, setLogoPreview] = useState(settings.logo);

  const { register, handleSubmit, formState: { errors } } = useForm({
    defaultValues: {
      shopName: settings.shopName,
      ownerName: settings.ownerName,
      gstNumber: settings.gstNumber,
      address: settings.address,
      phone: settings.phone,
      email: settings.email,
      monthlyTarget: settings.monthlyTarget,
      currency: settings.currency
    }
  });

  const onSubmit = (data) => {
    updateSettings({
      ...data,
      monthlyTarget: Number(data.monthlyTarget),
      logo: logoPreview
    });
  };

  // Handle mock logo select
  const handleLogoChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setLogoPreview(reader.result);
        triggerToast("Mock Logo uploaded (Visual Only). Save changes to persist.", "info");
      };
      reader.readAsDataURL(file);
    }
  };

  // Handle JSON file restore
  const handleRestoreFile = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        restoreData(event.target.result);
      };
      reader.readAsText(file);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      
      {/* Title */}
      <div>
        <h2 className="text-xl font-bold tracking-tight text-slate-800 dark:text-slate-100">Shop Settings</h2>
        <p className="text-xs text-slate-400 dark:text-slate-500">Customize invoice branding headers, configure monthly performance targets, toggle dark modes, and backup database assets</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* Left Column: General Configuration forms */}
        <div className="md:col-span-2 glass-panel p-6 rounded-[20px] space-y-6">
          
          <div className="pb-3 border-b border-slate-100 dark:border-slate-800 flex items-center gap-1.5 text-slate-805 dark:text-slate-100 font-bold">
            <FiSettings />
            <h4>Shop Profile Details</h4>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            
            {/* Shop name */}
            <div>
              <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">Registered Shop Name</label>
              <input
                type="text"
                {...register("shopName", { required: "Required" })}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200/50 dark:border-slate-800 rounded-xl text-xs outline-none transition-all dark:text-white"
              />
            </div>

            {/* Owner name & GST */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">Owner / Proprietor</label>
                <input
                  type="text"
                  {...register("ownerName", { required: "Required" })}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-955 border border-slate-200/50 dark:border-slate-800 rounded-xl text-xs outline-none transition-all dark:text-white"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">GSTIN Number</label>
                <input
                  type="text"
                  {...register("gstNumber", { required: "Required" })}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-955 border border-slate-200/50 dark:border-slate-800 rounded-xl text-xs outline-none transition-all dark:text-white font-mono"
                />
              </div>
            </div>

            {/* Address */}
            <div>
              <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">Shop/Warehouse Address</label>
              <input
                type="text"
                {...register("address", { required: "Required" })}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-955 border border-slate-200/50 dark:border-slate-800 rounded-xl text-xs outline-none transition-all dark:text-white"
              />
            </div>

            {/* Contact Phone & Email */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">Proprietor Contact #</label>
                <input
                  type="text"
                  {...register("phone", { required: "Required" })}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-955 border border-slate-200/50 dark:border-slate-800 rounded-xl text-xs outline-none transition-all dark:text-white"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">Corporate Email Address</label>
                <input
                  type="email"
                  {...register("email", { required: "Required" })}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-955 border border-slate-200/50 dark:border-slate-800 rounded-xl text-xs outline-none transition-all dark:text-white"
                />
              </div>
            </div>

            {/* Monthly Target and Currency */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">Monthly Sales Target (₹)</label>
                <input
                  type="number"
                  {...register("monthlyTarget")}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-955 border border-slate-200/50 dark:border-slate-800 rounded-xl text-xs outline-none transition-all dark:text-white"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">Standard Currency Mode</label>
                <select
                  {...register("currency")}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-955 border border-slate-200/50 dark:border-slate-800 rounded-xl text-xs outline-none transition-all dark:text-white"
                >
                  <option value="INR">INR (₹) Indian Rupee</option>
                  <option value="USD">USD ($) United States Dollar</option>
                </select>
              </div>
            </div>

            <button
              type="submit"
              className="flex items-center justify-center gap-1.5 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow-md shadow-blue-500/20 transition-all cursor-pointer"
            >
              <FiSave className="w-4 h-4" />
              <span>Save Profile Config</span>
            </button>
          </form>

        </div>

        {/* Right Column: Theme selection, Logo branding and backup/restore */}
        <div className="space-y-6">
          
          {/* Theme card */}
          <div className="glass-panel p-5 rounded-[20px] text-center space-y-4">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 text-left">Display Theme Mode</h4>
            <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 dark:bg-slate-950 rounded-xl">
              <button
                onClick={() => updateSettings({ theme: 'light' })}
                className={`py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  settings.theme === 'light' 
                    ? 'bg-white text-blue-600 shadow-sm' 
                    : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                <FiSun />
                <span>Light</span>
              </button>
              <button
                onClick={() => updateSettings({ theme: 'dark' })}
                className={`py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  settings.theme === 'dark' 
                    ? 'bg-slate-800 text-blue-400 shadow-sm' 
                    : 'text-slate-500 hover:text-slate-350'
                }`}
              >
                <FiMoon />
                <span>Dark</span>
              </button>
            </div>
          </div>

          {/* Logo Branding */}
          <div className="glass-panel p-5 rounded-[20px] text-center space-y-4">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 text-left">Brand Invoice Logo</h4>
            <div className="w-20 h-20 rounded-2xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-850 flex items-center justify-center mx-auto overflow-hidden relative group">
              {logoPreview ? (
                <img src={logoPreview} alt="Logo" className="w-full h-full object-cover" />
              ) : (
                <FiImage className="w-8 h-8 text-slate-400" />
              )}
            </div>
            
            <label className="inline-flex items-center justify-center gap-1.5 w-full py-2 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-850 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-350 shadow-sm transition-all cursor-pointer">
              <FiUpload className="w-4 h-4" />
              <span>Select Brand Icon</span>
              <input 
                type="file" 
                accept="image/*" 
                onChange={handleLogoChange} 
                className="hidden" 
              />
            </label>
          </div>

          {/* DB Operations Backup/Restore */}
          <div className="glass-panel p-5 rounded-[20px] space-y-4">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">Database Storage Actions</h4>
            
            <div className="space-y-3">
              {/* Backup */}
              <button
                onClick={backupData}
                className="flex items-center justify-center gap-2 w-full py-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-850 dark:hover:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-300 rounded-xl transition-all cursor-pointer"
              >
                <FiDatabase className="w-4 h-4" />
                <span>Backup Local Database</span>
              </button>

              {/* Restore */}
              <label className="flex items-center justify-center gap-2 w-full py-2.5 border border-dashed border-slate-250 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-850 text-xs font-bold text-slate-700 dark:text-slate-300 rounded-xl transition-all cursor-pointer mb-2">
                <FiRefreshCw className="w-4 h-4" />
                <span>Restore JSON Database</span>
                <input 
                  type="file" 
                  accept=".json" 
                  onChange={handleRestoreFile} 
                  className="hidden" 
                />
              </label>

              {/* Reset to Zero */}
              <button
                type="button"
                onClick={() => {
                  if (window.confirm("WARNING: This will reset all stock counts to 0 and completely clear your sales, purchase, and expense logs. Proceed?")) {
                    resetDataToZero();
                  }
                }}
                className="flex items-center justify-center gap-2 w-full py-2.5 bg-red-50 hover:bg-red-100 dark:bg-red-950/20 dark:hover:bg-red-950/40 text-xs font-bold text-red-650 dark:text-red-400 rounded-xl transition-all cursor-pointer border border-red-200/50 dark:border-red-950/50"
              >
                <FiTrash2 className="w-4 h-4" />
                <span>Reset Database to Zero</span>
              </button>
            </div>
          </div>

        </div>

      </div>

    </div>
  );
};

export default Settings;
