import { useState } from 'react';


// make it bigger

// database for custom variables

// Utility function to generate all possible combinations
const generateCombinations = (formData) => {
  // Helper function to get all values for a field
  const getFieldValues = (fieldName, value) => {
    // Handle range inputs with "-" character (e.g., "25-30")
    if (typeof value === 'string' && value.includes('-')) {
      const rangeMatch = value.match(/^(\d+)-(\d+)$/);
      if (rangeMatch) {
        const min = parseInt(rangeMatch[1]);
        const max = parseInt(rangeMatch[2]);
        if (!isNaN(min) && !isNaN(max) && min <= max) {
          const values = [];
          for (let i = min; i <= max; i++) {
            values.push(i.toString());
          }
          return values;
        }
      }
    }
    
    // Handle range inputs (ageMin/ageMax) - legacy support
    if (fieldName === 'age' && formData.ageMin && formData.ageMax) {
      const min = parseInt(formData.ageMin);
      const max = parseInt(formData.ageMax);
      if (isNaN(min) || isNaN(max) || min > max) {
        return [value || ''];
      }
      const values = [];
      for (let i = min; i <= max; i++) {
        values.push(i.toString());
      }
      return values;
    }
    // Handle blood pressure range inputs
    if (fieldName === 'bloodPressureSys') {
      const values = [];
      if (value === '<90') {
        for (let i = 50; i < 90; i+= 10) {
          values.push(i.toString());
        }
        return values;
      }
      else if (value === '>90') {
        for (let i = 90; i <= 120; i+= 10) {
          values.push(i.toString());
        }
        return values;
      }
    }
    
    // Handle multiple selections (comma-separated values)
    if (typeof value === 'string' && value.includes(',')) {
      return value.split(',').map(v => v.trim()).filter(v => v);
    }
    
    // Handle arrays (if any)
    if (Array.isArray(value)) {
      return value;
    }
    
    // Single value - return as array
    return [value || ''];
  };

  // Helper function to get all possible values for each field
  const getFieldCombinations = () => {
    const fieldCombinations = {};
    
    // Process each field
    Object.keys(formData).forEach(key => {
      if (key === 'ageMin' || key === 'ageMax' || key === 'customVariables') {
        // Skip these as they're handled separately
        return;
      }
      
      const value = formData[key];
      fieldCombinations[key] = getFieldValues(key, value);
    });

    // Process custom variables
    if (formData.customVariables && formData.customVariables.length > 0) {
      formData.customVariables.forEach((customVar, index) => {
        if (customVar.name && customVar.name.trim()) {
          fieldCombinations[customVar.name.trim()] = [customVar.value || ''];
        }
      });
    }
    
    return fieldCombinations;
  };

  // Generate all combinations using cartesian product
  const generateCartesianProduct = (obj) => {
    const keys = Object.keys(obj);
    const values = Object.values(obj);
    const result = [];
    
    const generateCombinations = (current, index) => {
      if (index === keys.length) {
        result.push({ ...current });
        return;
      }
      
      const key = keys[index];
      const valuesForKey = values[index];
      
      for (const value of valuesForKey) {
        current[key] = value;
        generateCombinations(current, index + 1);
      }
    };
    
    generateCombinations({}, 0);
    return result;
  };

  const fieldCombinations = getFieldCombinations();
  const allCombinations = generateCartesianProduct(fieldCombinations);
  
  // Filter out combinations where all values are empty or default
  const filteredCombinations = allCombinations.filter(combination => {
    // Check if at least one field has a meaningful value
    return Object.values(combination).some(value => 
      value !== '' && value !== null && value !== undefined
    );
  });
  
  return filteredCombinations;
};

// Main App component
export default function App() {
  const [formData, setFormData] = useState({
    scenario: '',
    hematochezia: '',
    hematemesis: '',
    melena: '',
    anemia: '',
    duration: '',
    age: '', // New field for ranged input with "-"
    ageMin: '', // Legacy support
    ageMax: '', // Legacy support
    gender: '',
    syncope: false,
    priorGIB: false,
    unstableCAD: false,
    copd: false,
    chronicRenalFailure: false,
    riskForStressUlcer: false,
    cirrhosis: false,
    anticoagulationUse: false,
    bloodPressureSys: '',
    bloodPressureDia: '',
    heartRate: '',
    orthostasis: false,
    ngLavage: '',
    rectalExam: '',
    hemoglobinCount: '',
    hemoglobinDrop: '',
    platelets: '',
    inr: '',
    bunCrRatio: '',
    baselineBunCrRatio: '',
    timeLastBowelMovement: '',
    timeOfDay: '',
    recentEndoscopy: '',
    customVariables: [],
    name: '',
    email: '',
    tel: '',
    npi: '',
    comments: '',
  });

  const [dataToExport, setDataToExport] = useState(null);
  const [csvData, setCsvData] = useState(null);
  const [copyStatus, setCopyStatus] = useState({ json: 'Copy to Clipboard', csv: 'Copy to Clipboard' });
  const [submitStatus, setSubmitStatus] = useState(null); // New state to track submission status
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [combinationPreview, setCombinationPreview] = useState(null); // Preview of combinations

  // handle the form changes after the user has finished filling out the text area
  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    
    // Allow any input during typing - no validation here
    setFormData({
      ...formData,
      [name]: type === 'checkbox' ? checked : value,
    });
    
    // Clear combination preview when form changes
    setCombinationPreview(null);
  };

  // New handler for multi-select changes
  const handleMultiSelectChange = (name, selectedOptions) => {
    setFormData({
      ...formData,
      [name]: selectedOptions.join(', '),
    });
    
    // Clear combination preview when form changes
    setCombinationPreview(null);
  };

  // Handler for adding custom variables
  const handleAddCustomVariable = () => {
    setFormData({
      ...formData,
      customVariables: [...formData.customVariables, { name: '', value: '' }]
    });
    setCombinationPreview(null);
  };

  // Handler for removing custom variables
  const handleRemoveCustomVariable = (index) => {
    const updatedVariables = formData.customVariables.filter((_, i) => i !== index);
    setFormData({
      ...formData,
      customVariables: updatedVariables
    });
    setCombinationPreview(null);
  };

  // Handler for updating custom variables
  const handleCustomVariableChange = (index, field, value) => {
    const updatedVariables = [...formData.customVariables];
    updatedVariables[index] = {
      ...updatedVariables[index],
      [field]: value
    };
    setFormData({
      ...formData,
      customVariables: updatedVariables
    });
    setCombinationPreview(null);
  };

  const handlePreviewCombinations = () => {
    // Validate age range format before generating combinations
    if (formData.age && formData.age.includes('-')) {
      const rangeMatch = formData.age.match(/^(\d+)-(\d+)$/);
      if (!rangeMatch) {
        setSubmitStatus({
          type: 'error',
          message: 'Invalid age range format. Please use format like "25-30" for age ranges.'
        });
        return;
      }
      const min = parseInt(rangeMatch[1]);
      const max = parseInt(rangeMatch[2]);
      if (isNaN(min) || isNaN(max) || min > max) {
        setSubmitStatus({
          type: 'error',
          message: 'Invalid age range. Minimum age must be less than or equal to maximum age.'
        });
        return;
      }
    }
    
    const combinations = generateCombinations(formData);
    
    if (combinations.length > 1000) {
      setSubmitStatus({
        type: 'warning',
        message: `Warning: ${combinations.length} combinations will be generated. This may take a while to process and submit.`
      });
    }
    
    setCombinationPreview({
      count: combinations.length,
      preview: combinations.slice(0, Math.min(1000, combinations.length)), // Show up to 1000 combinations
      allCombinations: combinations
    });
  };

  const handleTabulateData = () => {
    // Generate JSON output
    const jsonOutput = JSON.stringify(formData, null, 2);
    setDataToExport(jsonOutput);

    // Generate CSV output with variables and data in separate rows
    const headers = Object.keys(formData).join(',');
    const values = Object.values(formData).map(val => {
      if (typeof val === 'boolean') {
        return val ? 'Yes' : 'No';
      }
      if (typeof val === 'string' && val.includes(',')) {
        return `"${val}"`;
      }
      return val;
    }).join(',');
    setCsvData(`${headers}\n${values}`);

    setCopyStatus({ json: 'Copy to Clipboard', csv: 'Copy to Clipboard' });
  };

  const handleCopyToClipboard = (format) => {
    let data;
    if (format === 'json') {
      data = dataToExport;
    } else if (format === 'csv') {
      data = csvData;
    }

    const el = document.createElement('textarea');
    el.value = data;
    document.body.appendChild(el);
    el.select();
    document.execCommand('copy');
    document.body.removeChild(el);
    setCopyStatus({ ...copyStatus, [format]: 'Copied!' });
    setTimeout(() => {
      setCopyStatus({ ...copyStatus, [format]: 'Copy to Clipboard' });
    }, 2000);
  };

  const handleExportXLS = () => {
    const headers = Object.keys(formData).map(key => `<th>${key}</th>`).join('');
    const values = Object.values(formData).map(val => {
      const displayVal = typeof val === 'boolean' ? (val ? 'Yes' : 'No') : val;
      return `<td>${displayVal}</td>`;
    }).join('');

    const htmlTable = `
      <table>
        <thead>
          <tr>${headers}</tr>
        </thead>
        <tbody>
          <tr>${values}</tr>
        </tbody>
      </table>
    `;

    const a = document.createElement('a');
    a.href = 'data:application/vnd.ms-excel,' + encodeURIComponent(htmlTable);
    a.download = 'gi-bleeding-data.xls';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleSubmitForm = async (event) => {
    // Prevent the default form submission behavior
    event.preventDefault(); 
    setIsSubmitting(true);
    setSubmitStatus(null); // Reset status message

    try {
      // Validate age range format before generating combinations
      if (formData.age && formData.age.includes('-')) {
        const rangeMatch = formData.age.match(/^(\d+)-(\d+)$/);
        if (!rangeMatch) {
          throw new Error('Invalid age range format. Please use format like "25-30" for age ranges.');
        }
        const min = parseInt(rangeMatch[1]);
        const max = parseInt(rangeMatch[2]);
        if (isNaN(min) || isNaN(max) || min > max) {
          throw new Error('Invalid age range. Minimum age must be less than or equal to maximum age.');
        }
      }
      
      // Generate all possible combinations
      const combinations = generateCombinations(formData);
      
      console.log(`Generated ${combinations.length} combinations:`, combinations);
      
      if (combinations.length === 0) {
        throw new Error('No valid combinations generated');
      }

      if (combinations.length > 10000) {
        throw new Error(`Too many combinations (${combinations.length}). Please reduce the range or number of selections to generate fewer than 10,000 combinations.`);
      }

      // Backend API endpoint for bulk submission
      const isDevelopment = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
      const baseUrl = isDevelopment ? 'http://localhost:5000' : 'https://ubergi-form.vercel.app';
      const endpointUrl = `${baseUrl}/api/submit-gi-data-bulk`; 

      // Send all combinations in a single request
      const response = await fetch(endpointUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(combinations),
      });

      if (response.ok) {
        const result = await response.json();
        setSubmitStatus({
          type: 'success',
          message: `Successfully submitted all ${combinations.length} combinations to MongoDB!`
        });
        console.log('Bulk submission successful:', result);
      } else {
        const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
        throw new Error(`Submission failed: ${response.status} - ${errorData.error || errorData.message || 'Unknown error'}`);
      }
      
    } catch (error) {
      // Handle network errors or errors thrown from the try block
      setSubmitStatus({
        type: 'error',
        message: `Submission failed. Check console for details. Error: ${error.message}`
      });
      console.error('Submission error:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Reusable components for form fields
  const FormSection = ({ title, children }) => (
    <div className="bg-gray-50 p-6 rounded-lg border border-gray-200">
                  <h3 className="text-xl font-semibold text-gray-800 mb-4">{title}</h3>
      <div className="space-y-4">
        {children}
      </div>
    </div>
  );

  const SelectInput = ({ label, name, value, onChange, options, labelColor = 'text-gray-700', labelSize = 'text-lg', fontWeight = 'font-medium', borderColor = 'border-gray-300' }) => (
    <div className="input-group">
      <label htmlFor={name} className={`input-label ${labelSize} ${fontWeight} ${labelColor}`}>
        {label}
      </label>
      <select
        name={name}
        id={name}
        value={value}
        onChange={onChange}
        className="form-select input-field focus:ring-2 focus:ring-red-500 focus:border-red-500"
      >
        {options.map((option, index) => (
          <option key={index} value={option}>
            {option}
          </option>
        ))}
      </select>
    </div>
  );

  const CheckboxInput = ({ label, name, checked, onChange }) => (
    <div className="checkbox-group">
      <input
        id={name}
        name={name}
        type="checkbox"
        checked={checked}
        onChange={onChange}
        className="checkbox-input"
      />
      <label htmlFor={name} className="checkbox-label text-lg font-medium">
        {label}
      </label>
    </div>
  );

  const TextInput = ({ label, name, type = 'text', value, onChange, step }) => (
    <div className="input-group">
      <label htmlFor={name} className="input-label text-lg font-medium">
        {label}
      </label>
      <input
        type={type}
        name={name}
        id={name}
        value={value}
        onChange={onChange}
        step={step}
        className="form-input input-field"
      />
    </div>
  );



  const RangeInputWithDash = ({ label, name, value, onChange, placeholder = "e.g., 25-30" }) => (
    <div className="w-full flex items-center justify-between space-x-4">
      <label htmlFor={name} className="block text-lg font-medium text-gray-700 flex-shrink-0">
        {label}
      </label>
      <div className="flex flex-col w-full flex-1">
        <input
          type="text"
          name={name}
          id={name}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          className="form-input"
        />
        <p className="text-sm text-gray-500 mt-1 italic">
          Use format: min-max (e.g., 25-30 for ages 25 through 30)
        </p>
      </div>
    </div>
  );

  // New MultiSelectInput component for multiple selections
  const MultiSelectInput = ({ label, name, value, onChange, options, labelColor = 'text-gray-700', labelSize = 'text-lg', fontWeight = 'font-medium', borderColor = 'border-gray-300' }) => {
    const selectedValues = value ? value.split(',').map(v => v.trim()).filter(v => v) : [];
    const [isOpen, setIsOpen] = useState(false);
    
    const handleOptionToggle = (option) => {
      let newSelectedValues;
      
      if (option === 'None' || option === 'Brown') {
        // If "None" or "Brown" is selected, clear all other selections
        if (selectedValues.includes(option)) {
          newSelectedValues = [];
        } else {
          newSelectedValues = [option];
        }
      } else {
        // If selecting a non-"None"/"Brown" option, remove "None" and "Brown" if they were selected
        if (selectedValues.includes(option)) {
          // Remove option if already selected
          newSelectedValues = selectedValues.filter(v => v !== option);
        } else {
          // Add option if not selected, and remove "None" and "Brown" if they were selected
          newSelectedValues = [...selectedValues.filter(v => v !== 'None' && v !== 'Brown'), option];
        }
      }
      
      onChange(name, newSelectedValues);
    };

    const toggleDropdown = () => {
      setIsOpen(!isOpen);
    };

    const closeDropdown = () => {
      setTimeout(() => setIsOpen(false), 200);
    };

    return (
      <div className="input-group">
        <label htmlFor={name} className={`input-label ${labelSize} ${fontWeight} ${labelColor}`}>
          {label}
        </label>
        <div className="flex-1 relative">
          <button
            type="button"
            onClick={toggleDropdown}
            onBlur={closeDropdown}
            className="w-full px-3 py-2.5 border border-gray-300 rounded-md focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition-all duration-200 bg-white text-left text-gray-900 min-h-[42px] flex items-center justify-between"
          >
                              <span className={`${selectedValues.length > 0 ? 'text-gray-900' : 'text-gray-400'} text-base`}>
                    {selectedValues.length > 0 ? selectedValues.join(', ') : 'Select options...'}
                  </span>
            <svg className={`w-5 h-5 text-gray-400 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </button>
          
          {isOpen && (
            <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-md shadow-lg max-h-60 overflow-auto">
              {options.map((option, index) => (
                <label key={index} className="flex items-center px-3 py-2 hover:bg-gray-50 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={selectedValues.includes(option)}
                    onChange={() => handleOptionToggle(option)}
                    className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded mr-3"
                  />
                  <span className="text-base text-gray-700">{option}</span>
                </label>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="h-screen-content bg-page flex items-center justify-center p-4 sm:p-6 font-sans">
      <div className="bg-page p-6 sm:p-8 w-form space-section">
        <div className="text-center space-y-3 fade-in">
          <h1 className="text-heading text-gradient">
            GI Bleeding Decision Support System
          </h1>
          <p className="text-lg text-gray-600">
            Enter data for the following scenarios to generate patient combinations
          </p>
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="text-xl font-medium text-gray-900">Select Scenario</h2>
          </div>
          <div className="card-body">
            <SelectInput
              label="Pick a Scenario"
              name="scenario"
              value={formData.scenario}
              onChange={handleChange}
              options={[
                '',
                'Upper Source of Bleeding requiring Urgent Endoscopy (<4 hours).',
                'Upper GI source of bleeding requiring emergent endoscopy (<12 hours).',
                'Middle source of GI bleeding requiring inpatient Endoscopy.',
                'Middle source of GI bleeding not require inpatient endoscopy.',
                'Lower source of GI bleeding requiring rapid purge and emergent endoscopy (<12 hours).',
                'Lower source of GI bleeding, not requiring inpatient endoscopy.',
                'GI Bleeding requiring Outpatient Endoscopy.'
              ]}
              labelColor="text-gray-700"
              labelSize="text-base"
              fontWeight="font-medium"
              borderColor="border-gray-300"
            />
          </div>
        </div>

        <form onSubmit={handleSubmitForm} className="space-form">
          {/* Patient Vitals and History */}
          <div className="desktop-grid">
            <FormSection title="Patient Presentation & Vitals">
              <div className="space-inputs">
                <RangeInputWithDash label="Age (years)" name="age" value={formData.age} onChange={handleChange} />
                <SelectInput 
                  label="Gender" 
                  name="gender" 
                  value={formData.gender} 
                  onChange={handleChange} 
                  options={['', 'Male', 'Female', 'Either Male or Female']} 
                />
                <SelectInput 
                  label="Duration (days)" 
                  name="duration" 
                  value={formData.duration} 
                  onChange={handleChange} 
                  options={['', '0-1', '1-3', '>3']} 
                />
                <SelectInput 
                  label="Systolic BP (mmHg)" 
                  name="bloodPressureSys" 
                  value={formData.bloodPressureSys} 
                  onChange={handleChange} 
                  options={['', '<90', '>90']} 
                />
                <SelectInput 
                  label="Diastolic BP (mmHg)" 
                  name="bloodPressureDia" 
                  value={formData.bloodPressureDia} 
                  onChange={handleChange} 
                  options={['', '<60', '>60']} 
                />
                <SelectInput 
                  label="Heart Rate (bpm)" 
                  name="heartRate" 
                  value={formData.heartRate} 
                  onChange={handleChange} 
                  options={['', '<100', '>100']} 
                />
                <SelectInput 
                  label="Recent endoscopy" 
                  name="recentEndoscopy" 
                  value={formData.recentEndoscopy} 
                  onChange={handleChange} 
                  options={['', '<3 years', '>3 years']} 
                />
              </div>
            </FormSection>

            <FormSection title="Signs & Symptoms">
              <div className="space-inputs">
                <MultiSelectInput 
                  label="Hematochezia" 
                  name="hematochezia" 
                  value={formData.hematochezia} 
                  onChange={handleMultiSelectChange} 
                  options={['None', 'Small blood', 'Copious Blood clots']} 
                />
                <MultiSelectInput 
                  label="Hematemesis" 
                  name="hematemesis" 
                  value={formData.hematemesis} 
                  onChange={handleMultiSelectChange} 
                  options={['None', 'Coffee grounds', 'Copious Blood clots']} 
                />
                <SelectInput 
                  label="Melena" 
                  name="melena" 
                  value={formData.melena} 
                  onChange={handleChange} 
                  options={['', 'Brown', 'Dark', 'Pitch Black']} 
                />
                <SelectInput 
                  label="Anemia" 
                  name="anemia" 
                  value={formData.anemia} 
                  onChange={handleChange} 
                  options={['', 'Present', 'Absent']} 
                />
                <MultiSelectInput 
                  label="Last Bowel Movement" 
                  name="timeLastBowelMovement" 
                  value={formData.timeLastBowelMovement} 
                  onChange={handleMultiSelectChange} 
                  options={['Brown', 'Black', 'Small blood', 'Red clots']} 
                />
                <CheckboxInput label="Syncope" name="syncope" checked={formData.syncope} onChange={handleChange} />
                <CheckboxInput label="Orthostasis" name="orthostasis" checked={formData.orthostasis} onChange={handleChange} />
                <SelectInput 
                  label="NG Lavage" 
                  name="ngLavage" 
                  value={formData.ngLavage} 
                  onChange={handleChange} 
                  options={['', 'None', 'Coffee grounds', 'Ongoing hemorrhage']} 
                />
                <MultiSelectInput 
                  label="Rectal Exam" 
                  name="rectalExam" 
                  value={formData.rectalExam} 
                  onChange={handleMultiSelectChange} 
                  options={['Brown', 'Black', 'Small blood', 'Red clots']} 
                />
              </div>
            </FormSection>
          </div>

          {/* Comorbidities & Medications */}
          <FormSection title="Comorbidities & Medications">
            <div className="desktop-sidebar">
              <CheckboxInput label="History of prior GIB" name="priorGIB" checked={formData.priorGIB} onChange={handleChange} />
              <CheckboxInput label="Unstable CAD" name="unstableCAD" checked={formData.unstableCAD} onChange={handleChange} />
              <CheckboxInput label="COPD" name="copd" checked={formData.copd} onChange={handleChange} />
              <CheckboxInput label="Chronic Renal Failure" name="chronicRenalFailure" checked={formData.chronicRenalFailure} onChange={handleChange} />
              <CheckboxInput label="Risk for stress ulcer" name="riskForStressUlcer" checked={formData.riskForStressUlcer} onChange={handleChange} />
              <CheckboxInput label="Cirrhosis" name="cirrhosis" checked={formData.cirrhosis} onChange={handleChange} />
              <CheckboxInput label="Anticoagulation use" name="anticoagulationUse" checked={formData.anticoagulationUse} onChange={handleChange} />
            </div>
          </FormSection>

          {/* Laboratory Values */}
          <FormSection title="Laboratory Values">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              <SelectInput 
                label="Hemoglobin count (g/dL)" 
                name="hemoglobinCount" 
                value={formData.hemoglobinCount} 
                onChange={handleChange} 
                options={['', '<8', '8-10', '>10']} 
              />
              <SelectInput 
                label="Hemoglobin Drop (g/dL)" 
                name="hemoglobinDrop" 
                value={formData.hemoglobinDrop} 
                onChange={handleChange} 
                options={['', '<2', '>3']} 
              />
              <SelectInput 
                label="Platelets (x10^3/µL)" 
                name="platelets" 
                value={formData.platelets} 
                onChange={handleChange} 
                options={['', '<100', '<150', '>150']} 
              />
              <SelectInput 
                label="INR" 
                name="inr" 
                value={formData.inr} 
                onChange={handleChange} 
                options={['', '<2.5', '>2.5']} 
              />
              <SelectInput 
                label="Baseline BUN/Cr Ratio" 
                name="baselineBunCrRatio" 
                value={formData.baselineBunCrRatio} 
                onChange={handleChange} 
                options={['', '<25', '>25']} 
              />
              <SelectInput 
                label="BUN/Cr Ratio" 
                name="bunCrRatio" 
                value={formData.bunCrRatio} 
                onChange={handleChange} 
                options={['', 'Rising', 'Falling']} 
              />
            </div>
          </FormSection>
          <div className="w-full">
            <SelectInput 
              label="Time of the day" 
              name="timeOfDay" 
              value={formData.timeOfDay} 
              onChange={handleChange} 
              options={['', '5AM-5PM', '5PM to 5AM']} 
            />
          </div>

          {/* Custom Variables Section */}
          <FormSection title="Custom Variables">
            <div className="flex items-center justify-between mb-4">
              <button
                type="button"
                onClick={handleAddCustomVariable}
                className="px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg shadow-sm hover:bg-blue-700 focus:ring-2 focus:ring-blue-500 transition-all duration-200"
              >
                + Add Variable
              </button>
            </div>
            
            {formData.customVariables.length === 0 ? (
              <div className="text-center py-8 text-gray-500 border-2 border-dashed border-gray-300 rounded-lg">
                <p>No custom variables added yet.</p>
                <p className="text-sm mt-1">Click "Add Variable" to add your own custom fields.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {formData.customVariables.map((variable, index) => (
                  <div key={index} className="flex items-center space-x-4 p-4 bg-gray-50 rounded-lg border border-gray-200">
                    <div className="flex-1">
                      <input
                        type="text"
                        placeholder="Variable name (e.g., Temperature, Blood Sugar)"
                        value={variable.name}
                        onChange={(e) => handleCustomVariableChange(index, 'name', e.target.value)}
                        className="form-input mb-2"
                      />
                      <input
                        type="text"
                        placeholder="Value (e.g., 98.6, 120 mg/dL)"
                        value={variable.value}
                        onChange={(e) => handleCustomVariableChange(index, 'value', e.target.value)}
                        className="form-input"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveCustomVariable(index)}
                      className="px-3 py-2 bg-red-600 text-white text-sm font-medium rounded-lg shadow-sm hover:bg-red-700 focus:ring-2 focus:ring-red-500 transition-all duration-200"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            )}
            
            <div className="mt-4">
              <label htmlFor="comments" className="block text-lg font-medium text-gray-700 mb-2">
                Additional Comments
              </label>
              <textarea
                id="comments"
                name="comments"
                rows="3"
                value={formData.comments}
                onChange={handleChange}
                placeholder="Any additional comments or notes about your decision-making process"
                className="form-input resize-none"
              ></textarea>
            </div>
          </FormSection>

          <div className="card">
            <div className="card-header">
              <h3 className="text-xl font-medium text-gray-900">Your Contact Information</h3>
            </div>
            <div className="card-body">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                <TextInput label="Name" name="name" type="text" value={formData.name} onChange={handleChange} />
                <TextInput label="Email" name="email" type="email" value={formData.email} onChange={handleChange} />
                <TextInput label="Tel" name="tel" type="tel" value={formData.tel} onChange={handleChange} />
                <TextInput label="NPI" name="npi" type="text" value={formData.npi} onChange={handleChange} />
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row justify-center mt-8 space-y-4 sm:space-y-0 sm:space-x-4 slide-up">
            <button
              type="button"
              onClick={handlePreviewCombinations}
              className="btn-primary"
            >
              Preview Combinations ({combinationPreview ? combinationPreview.count : '?'})
            </button>
            <button
              type="button"
              onClick={handleTabulateData}
              className="btn-secondary"
            >
              Tabulate Data for Export
            </button>
            <button
              type="submit"
              className={`${isSubmitting ? 'bg-gray-400 cursor-not-allowed' : 'btn-success'}`}
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Submitting...' : `Submit ${combinationPreview ? combinationPreview.count : 'All'} Combinations`}
            </button>
          </div>
        </form>

        {/* Display submission status */}
        {submitStatus && (
          <div className={`card fade-in ${
            submitStatus.type === 'success' 
              ? 'status-success' 
              : 'status-error'
          }`}>
            <div className="card-body">
              <div className="flex items-center space-x-3">
                {submitStatus.type === 'success' ? (
                  <svg className="w-6 h-6 text-success-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                ) : (
                  <svg className="w-6 h-6 text-error-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                )}
                <span className="text-lg font-medium">
                  {submitStatus.message}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Display tabulated data here */}
        {dataToExport && (
          <div className="card">
            <div className="card-header">
              <h2 className="text-xl font-medium text-gray-900 text-center">
                Tabulated Data for Export
              </h2>
            </div>
            <div className="card-body">

            <div className="mb-6 p-6 bg-white rounded-lg border border-gray-200 shadow-sm">
              <h3 className="text-xl font-medium text-gray-700 mb-4">
                JSON Output
              </h3>
              <pre className="whitespace-pre-wrap text-gray-700 leading-relaxed text-sm sm:text-base bg-gray-100 p-4 rounded-md overflow-x-auto border border-gray-200">
                {dataToExport}
              </pre>
              <button
                onClick={() => handleCopyToClipboard('json')}
                className="mt-4 px-6 py-3 bg-green-600 text-white text-sm font-medium rounded-lg shadow-sm hover:bg-green-700 focus:ring-2 focus:ring-green-500 transition-all duration-200"
              >
                {copyStatus.json}
              </button>
            </div>

            <div className="mb-6 p-6 bg-white rounded-lg border border-gray-200 shadow-sm">
              <h3 className="text-xl font-medium text-gray-700 mb-4">
                CSV Output
              </h3>
              <pre className="whitespace-pre-wrap text-gray-700 leading-relaxed text-sm sm:text-base bg-gray-100 p-4 rounded-md overflow-x-auto border border-gray-200">
                {csvData}
              </pre>
              <button
                onClick={() => handleCopyToClipboard('csv')}
                className="mt-4 px-6 py-3 bg-green-600 text-white text-sm font-medium rounded-lg shadow-sm hover:bg-green-700 focus:ring-2 focus:ring-green-500 transition-all duration-200"
              >
                {copyStatus.csv}
              </button>
            </div>

            <div className="p-6 bg-white rounded-lg border border-gray-200 shadow-sm">
              <h3 className="text-xl font-medium text-gray-700 mb-4">
                XLS Export
              </h3>
              <button
                onClick={handleExportXLS}
                className="px-6 py-3 bg-green-600 text-white text-sm font-medium rounded-lg shadow-sm hover:bg-green-700 focus:ring-2 focus:ring-green-500 transition-all duration-200"
              >
                Export as .xls
              </button>
            </div>
            </div>
          </div>
        )}

        {/* Display combination preview */}
        {combinationPreview && (
          <div className="card">
            <div className="card-header">
              <h2 className="text-xl font-medium text-gray-900 text-center">
                Combination Preview
              </h2>
            </div>
            <div className="card-body">
              <div className="text-center mb-6">
                <p className="text-lg text-gray-700 mb-2">
                  Showing a preview of up to 1000 combinations generated from your input.
                </p>
                <p className="text-xl font-medium text-primary-700 bg-primary-50 px-4 py-2 rounded-full inline-block">
                  Total combinations: {combinationPreview.count}
                </p>
                {combinationPreview.count > 1000 && (
                  <p className="text-sm text-orange-600 mt-2">
                    (Showing first 1000 combinations - scroll to see more)
                  </p>
                )}
              </div>
              <div className="overflow-x-auto overflow-y-auto max-h-96 bg-white rounded-lg border border-gray-200 shadow-sm">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th scope="col" className="px-6 py-4 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
                        Combination
                      </th>
                      <th scope="col" className="px-6 py-4 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
                        Scenario
                      </th>
                      <th scope="col" className="px-6 py-4 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
                        Hematochezia
                      </th>
                      <th scope="col" className="px-6 py-4 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
                        Hematemesis
                      </th>
                      <th scope="col" className="px-6 py-4 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
                        Melena
                      </th>
                      <th scope="col" className="px-6 py-4 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
                        Anemia
                      </th>
                      <th scope="col" className="px-6 py-4 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
                        Age
                      </th>
                      <th scope="col" className="px-6 py-4 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
                        Gender
                      </th>
                      <th scope="col" className="px-6 py-4 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
                        Duration
                      </th>
                      <th scope="col" className="px-6 py-4 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
                        Systolic BP
                      </th>
                      <th scope="col" className="px-6 py-4 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
                        Diastolic BP
                      </th>
                      <th scope="col" className="px-6 py-4 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
                        Heart Rate
                      </th>
                      <th scope="col" className="px-6 py-4 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
                        Recent Endoscopy
                      </th>
                      <th scope="col" className="px-6 py-4 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
                        Syncope
                      </th>
                      <th scope="col" className="px-6 py-4 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
                        Orthostasis
                      </th>
                      <th scope="col" className="px-6 py-4 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
                        NG Lavage
                      </th>
                      <th scope="col" className="px-6 py-4 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
                        Rectal Exam
                      </th>
                      <th scope="col" className="px-6 py-4 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
                        Hemoglobin Count
                      </th>
                      <th scope="col" className="px-6 py-4 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
                        Hemoglobin Drop
                      </th>
                      <th scope="col" className="px-6 py-4 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
                        Platelets
                      </th>
                      <th scope="col" className="px-6 py-4 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
                        INR
                      </th>
                      <th scope="col" className="px-6 py-4 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
                        BUN/Cr Ratio
                      </th>
                      <th scope="col" className="px-6 py-4 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
                        Time of Day
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-100">
                    {combinationPreview.preview.map((comb, index) => (
                      <tr key={index} className="hover:bg-blue-50 transition-colors duration-150">
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-blue-600">{index + 1}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">{comb.scenario || 'No selection'}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{comb.hematochezia || 'No selection'}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{comb.hematemesis || 'No selection'}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{comb.melena || 'No selection'}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{comb.anemia || 'No selection'}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{comb.age || 'No selection'}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{comb.gender || 'No selection'}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{comb.duration || 'No selection'}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{comb.bloodPressureSys || 'No selection'}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{comb.bloodPressureDia || 'No selection'}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{comb.heartRate || 'No selection'}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{comb.recentEndoscopy || 'No selection'}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{comb.syncope ? 'Yes' : 'No'}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{comb.orthostasis ? 'Yes' : 'No'}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{comb.ngLavage || 'No selection'}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{comb.rectalExam || 'No selection'}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{comb.hemoglobinCount || 'No selection'}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{comb.hemoglobinDrop || 'No selection'}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{comb.platelets || 'No selection'}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{comb.inr || 'No selection'}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{comb.bunCrRatio || 'No selection'}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{comb.timeOfDay || 'No selection'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
