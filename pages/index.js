import { useState, memo } from 'react';

// Your existing generateCombinations function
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
          const fieldName = customVar.name.trim();
          
          // Handle different input types for custom variables
          if (customVar.type === 'multiselect' && customVar.options && customVar.options.length > 0) {
            // For multi-select, use all the options as possible values
            fieldCombinations[fieldName] = customVar.options;
          } else {
            // For text input, use the value as-is
            fieldCombinations[fieldName] = [customVar.value || ''];
          }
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

// Function to format field names into readable labels
const formatFieldName = (fieldName) => {
  // Convert camelCase to readable format
  const formatted = fieldName
    .replace(/([A-Z])/g, ' $1')
    .replace(/^./, str => str.toUpperCase())
    .trim();
  
  // Handle special cases
  const specialCases = {
    'Blood Pressure Sys': 'Blood Pressure (Systolic)',
    'Blood Pressure': 'Blood Pressure',
    'Age': 'Age',
    'Gender': 'Gender',
    'Height': 'Height',
    'Weight': 'Weight',
    'Activity Level': 'Activity Level',
    'Location': 'Location',
    'Condition': 'Condition',
    'Treatment': 'Treatment'
  };
  
  return specialCases[formatted] || formatted;
};

// Function to add appropriate units/context to values
const formatValue = (fieldName, value) => {
  const lowerField = fieldName.toLowerCase();
  
  if (lowerField.includes('age')) {
    return `${value} years old`;
  } else if (lowerField.includes('height')) {
    // Assume it already has units, but add if needed
    return value.toString().match(/\d+$/) ? `${value} cm` : value;
  } else if (lowerField.includes('weight')) {
    return value.toString().match(/\d+$/) ? `${value} kg` : value;
  } else if (lowerField.includes('bloodpressure') || lowerField.includes('pressure')) {
    return `${value} mmHg`;
  } else if (lowerField.includes('temperature')) {
    return value.toString().match(/\d+$/) ? `${value}°C` : value;
  } else {
    return value;
  }
};

// Function to generate a paragraph from a combination object
const generateParagraph = (combination, options = {}) => {
  const { 
    template = null, 
    style = 'descriptive', // 'descriptive', 'clinical', 'narrative'
    includeIndex = false,
    index = null 
  } = options;

  if (!combination || Object.keys(combination).length === 0) {
    return "No data available.";
  }

  // Use custom template if provided
  if (template) {
    let paragraph = template;
    Object.keys(combination).forEach(key => {
      const placeholder = new RegExp(`\\{${key}\\}`, 'g');
      const formattedValue = formatValue(key, combination[key]);
      paragraph = paragraph.replace(placeholder, formattedValue);
    });
    return includeIndex && index !== null ? `${index}. ${paragraph}` : paragraph;
  }

  // Generate paragraph based on style
  const parts = [];
  const validEntries = Object.entries(combination).filter(([key, value]) => 
    value && value.toString().trim()
  );

  if (validEntries.length === 0) {
    return "No valid data to display.";
  }

  validEntries.forEach(([key, value]) => {
    const label = formatFieldName(key);
    const formattedValue = formatValue(key, value);
    parts.push({ label, value: formattedValue, key });
  });

  let paragraph = '';

  switch (style) {
    case 'clinical':
      // Clinical report style
      const clinicalParts = parts.map(part => `${part.label}: ${part.value}`);
      paragraph = `Patient profile - ${clinicalParts.join(', ')}.`;
      break;
      
    case 'narrative':
      // Story-like narrative
      if (parts.length === 1) {
        paragraph = `Consider a subject who is ${parts[0].value}.`;
      } else {
        const demographics = parts.filter(p => 
          p.key.toLowerCase().includes('age') || 
          p.key.toLowerCase().includes('gender')
        );
        const other = parts.filter(p => 
          !p.key.toLowerCase().includes('age') && 
          !p.key.toLowerCase().includes('gender')
        );
        
        if (demographics.length > 0) {
          const demoText = demographics.map(p => p.value).join(' and ');
          const otherText = other.length > 0 ? 
            `, with ${other.map(p => `${p.label.toLowerCase()} of ${p.value}`).join(' and ')}` : '';
          paragraph = `Consider a subject who is ${demoText}${otherText}.`;
        } else {
          paragraph = `Consider a subject with ${parts.map(p => `${p.label.toLowerCase()} of ${p.value}`).join(' and ')}.`;
        }
      }
      break;
      
    case 'descriptive':
    default:
      // Default descriptive style
      if (parts.length === 1) {
        paragraph = `Subject with ${parts[0].label.toLowerCase()}: ${parts[0].value}.`;
      } else if (parts.length === 2) {
        paragraph = `Subject with ${parts[0].label.toLowerCase()}: ${parts[0].value} and ${parts[1].label.toLowerCase()}: ${parts[1].value}.`;
      } else {
        const lastPart = parts.pop();
        const otherParts = parts.map(p => `${p.label.toLowerCase()}: ${p.value}`).join(', ');
        paragraph = `Subject with ${otherParts}, and ${lastPart.label.toLowerCase()}: ${lastPart.value}.`;
      }
      break;
  }

  return includeIndex && index !== null ? `${index}. ${paragraph}` : paragraph;
};

// Function to generate paragraphs for all combinations
const generateAllParagraphs = (formData, options = {}) => {
  const { 
    template = null,
    style = 'descriptive',
    limit = null,
    includeIndex = true,
    startIndex = 1 
  } = options;

  const combinations = generateCombinations(formData);
  const paragraphs = [];
  
  const maxCombinations = limit ? Math.min(combinations.length, limit) : combinations.length;
  
  for (let i = 0; i < maxCombinations; i++) {
    const paragraphOptions = {
      template,
      style,
      includeIndex,
      index: startIndex + i
    };
    
    const paragraph = generateParagraph(combinations[i], paragraphOptions);
    paragraphs.push({
      id: startIndex + i,
      combination: combinations[i],
      paragraph: paragraph
    });
  }
  
  return {
    paragraphs,
    totalCombinations: combinations.length,
    generatedCount: maxCombinations
  };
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
    case: ''
  });

  const [dataToExport, setDataToExport] = useState(null);
  const [csvData, setCsvData] = useState(null);
  const [copyStatus, setCopyStatus] = useState({ json: 'Copy to Clipboard', csv: 'Copy to Clipboard' });
  const [submitStatus, setSubmitStatus] = useState(null); // New state to track submission status
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [combinationPreview, setCombinationPreview] = useState(null); // Preview of combinations

// handle the form changes after the user has finished filling out the text area

// ✅ Dedicated handler for text inputs
const handleTextChange = (e) => {
  const { name, value } = e.target;

  setFormData(prev => ({
    ...prev,
    [name]: value,
  }));
};

const handleChange = (e) => {
  const { name, value, type, checked } = e.target;

  setFormData(prev => ({
    ...prev,
    [name]: type === 'checkbox' ? checked : value,
  }));
};

// New handler for multi-select changes
const handleMultiSelectChange = (name, selectedOptions) => {
  setFormData(prev => ({
    ...prev,
    [name]: selectedOptions.join(', '),
  }));
};

// Handler for adding custom variables
const handleAddCustomVariable = () => {
  setFormData(prev => ({
    ...prev,
    customVariables: [
      ...prev.customVariables,
      { name: '', value: '', type: 'textinput', options: [] }
    ]
  }));
};

// Handler for removing custom variables
const handleRemoveCustomVariable = (index) => {
  setFormData(prev => ({
    ...prev,
    customVariables: prev.customVariables.filter((_, i) => i !== index),
  }));
};

// Handler for updating custom variables
const handleCustomVariableChange = (index, field, value) => {
  setFormData(prev => {
    const updatedVariables = [...prev.customVariables];
    updatedVariables[index] = {
      ...updatedVariables[index],
      [field]: value
    };

    // If type changes, reset value and options
    if (field === 'type') {
      updatedVariables[index].value = '';
      if (value === 'textinput') {
        updatedVariables[index].options = [];
      } else if (
        value === 'multiselect' &&
        (!updatedVariables[index].options || updatedVariables[index].options.length === 0)
      ) {
        updatedVariables[index].options = ['Option 1', 'Option 2'];
      }
    }

    return { ...prev, customVariables: updatedVariables };
  });
};

// Handler for updating custom variable options
const handleCustomVariableOptionChange = (varIndex, optionIndex, value) => {
  setFormData(prev => {
    const updatedVariables = [...prev.customVariables];
    updatedVariables[varIndex].options[optionIndex] = value;
    return { ...prev, customVariables: updatedVariables };
  });
};

// Handler for adding options to custom variables
const handleAddCustomVariableOption = (varIndex) => {
  setFormData(prev => {
    const updatedVariables = [...prev.customVariables];
    updatedVariables[varIndex].options.push(
      `Option ${updatedVariables[varIndex].options.length + 1}`
    );
    return { ...prev, customVariables: updatedVariables };
  });
};

// Handler for removing options from custom variables
const handleRemoveCustomVariableOption = (varIndex, optionIndex) => {
  setFormData(prev => {
    const updatedVariables = [...prev.customVariables];
    updatedVariables[varIndex].options = updatedVariables[varIndex].options.filter(
      (_, i) => i !== optionIndex
    );
    return { ...prev, customVariables: updatedVariables };
  });
};

// Handler for multi-select changes in custom variables
const handleCustomVariableMultiSelectChange = (varIndex, selectedOptions) => {
  setFormData(prev => {
    const updatedVariables = [...prev.customVariables];
    updatedVariables[varIndex].value = selectedOptions.join(', ');
    return { ...prev, customVariables: updatedVariables };
  });
}

// Updated Preview handler (clear preview here instead of every keystroke)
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
    event.preventDefault();
    setIsSubmitting(true);
    setSubmitStatus(null);
  
    try {
      // ✅ Validate age range format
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
  
      // ✅ Generate all possible combinations
      const combinations = generateCombinations(formData);
      console.log(`Generated ${combinations.length} combinations:`, combinations);
  
      if (combinations.length === 0) {
        throw new Error('No valid combinations generated');
      }
  
      if (combinations.length > 10000) {
        throw new Error(
          `Too many combinations (${combinations.length}). Please reduce the range or number of selections to generate fewer than 10,000 combinations.`
        );
      }
  
      // ✅ Call Next.js API route (works in dev + prod automatically)
      const response = await fetch('/api/submit-gi-data-bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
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
        throw new Error(
          `Submission failed: ${response.status} - ${errorData.error || errorData.message || 'Unknown error'}`
        );
      }
    } catch (error) {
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
    <div className="bg-gray-50 p-6 rounded-lg border border-gray-200 mb-6">
      <h3 className="text-xl font-semibold text-gray-800 mb-4">{title}</h3>
      <div className="space-y-4">
        {children}
      </div>
    </div>
  );

  const RadioGroup = ({ label, name, value, options, onChange }) => (
    <div className="input-group border border-gray-700 p-4">
      <label className="block mb-2 text-lg font-medium text-gray-700">
        {label}
      </label>
      <div className="flex flex-col space-y-2">
        {options.map((option, idx) => (
          <label key={idx} className="inline-flex items-center space-x-2">
            <input
              type="radio"
              name={name}
              value={option}
              checked={value === option}
              onChange={(e) => onChange(e)}
              className="h-4 w-4 text-blue-600 border-gray-300 focus:ring-blue-500"
            />
            <span className="text-gray-700">{option || "None"}</span>
          </label>
        ))}
      </div>
    </div>
  );

  const CheckboxGroup = ({ label, name, value, options, onChange }) => {
    const selectedValues = value ? value.split(',').map(v => v.trim()) : [];
  
    const handleToggle = (option) => {
      let newValues;
      if (selectedValues.includes(option)) {
        newValues = selectedValues.filter(v => v !== option);
      } else {
        newValues = [...selectedValues, option];
      }
      onChange(name, newValues);  // reuse your handleMultiSelectChange
    };
  
    return (
      <div className="input-group border border-gray-700 p-4">
        <label className="block mb-2 text-lg font-medium text-gray-700">
          {label}
        </label>
        <div className="flex flex-col space-y-2">
          {options.map((option, idx) => (
            <label key={idx} className="inline-flex items-center space-x-2">
              <input
                type="checkbox"
                checked={selectedValues.includes(option)}
                onChange={() => handleToggle(option)}
                className="h-4 w-4 text-blue-600 border-gray-300 focus:ring-blue-500"
              />
              <span className="text-gray-700">{option}</span>
            </label>
          ))}
        </div>
      </div>
    );
  };

  const SelectInput = ({ label, name, value, onChange, options, labelColor = 'text-gray-700', labelSize = 'text-lg', fontWeight = 'font-medium', borderColor = 'border-gray-300' }) => (
    <div className="input-group border border-gray-700 p-4">
      <label htmlFor={name} className={`block mb-2 ${labelSize} ${fontWeight} ${labelColor}`}>
        {label}
      </label>
      <select
        name={name}
        id={name}
        value={value}
        onChange={onChange}
        className={`w-full px-3 py-2 border ${borderColor} border-red-400 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-red-500`}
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
    <div className="flex items-center space-x-3 border-gray-700 p-4">
      <input
        id={name}
        name={name}
        type="checkbox"
        checked={checked}
        onChange={onChange}
        className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
      />
      <label htmlFor={name} className="text-lg font-medium text-gray-700">
        {label}
      </label>
    </div>
  );

  const TextInput = ({ label, name, type = 'text', value, onChange, step, placeholder }) => (
    <div className="input-group">
      <label htmlFor={name} className="block mb-2 text-lg font-medium text-gray-700">
        {label}
      </label>
      <input
        type={type}
        name={name}
        id={name}
        value={value}
        onChange={onChange}
        step={step}
        placeholder={placeholder}
        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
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
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
        />
        <p className="text-sm text-gray-500 mt-1 italic">
          Use format: min-max (e.g., 25-30 for ages 25 through 30)
        </p>
      </div>
    </div>
  );

  // New MultiSelectInput component for multiple selections
  const MultiSelectInput = ({ label, name, value, onChange, options, labelColor = 'text-gray-700', labelSize = 'text-lg', fontWeight = 'font-medium', borderColor = 'border-red-300' }) => {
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
        <label htmlFor={name} className={`block mb-2 ${labelSize} ${fontWeight} ${labelColor}`}>
          {label}
        </label>
        <div className="flex-1 relative">
          <button
            type="button"
            onClick={toggleDropdown}
            onBlur={closeDropdown}
            className="w-full px-3 py-2.5 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200 bg-white text-left text-gray-900 min-h-[42px] flex items-center justify-between"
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

  // Custom Variable Multi-Select Component
  const CustomVariableMultiSelectInput = ({ options, value, onChange }) => {
    // For multiselect, we don't need to track selected values since all options are used
    // This component is now just for display purposes
    return (
      <div className="p-3 bg-blue-50 border border-blue-200 rounded-md">
        <p className="text-sm text-blue-700 font-medium mb-2">
          All options will be used as values for combinations:
        </p>
        <div className="flex flex-wrap gap-2">
          {options.map((option, index) => (
            <span key={index} className="px-2 py-1 bg-blue-100 text-blue-800 text-sm rounded">
              {option}
            </span>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center p-4">
      <div className="bg-white p-8 w-full max-w-6xl rounded-lg shadow-lg space-y-6">
        <div className="text-center space-y-3">
          <h1 className="text-4xl font-bold text-blue-600">
          Fill out this form as best as you can to create your Avatar. 
It will answer your consults and calls just like you.

          </h1>
        </div>

        <div className="bg-white p-6 rounded-lg border border-gray-200">
          <div className="mb-4">
            <h2 className="text-xl font-medium text-gray-900">Select Scenario</h2>
          </div>
          <div>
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
            />
          </div>
        </div>

        <form onSubmit={handleSubmitForm} className="space-y-6">
          {/* Patient Vitals and History */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <FormSection title="Patient Presentation & Vitals">
              <RangeInputWithDash label="Age (years)" name="age" value={formData.age} onChange={handleChange} />
              <RadioGroup 
                label="Gender" 
                name="gender" 
                value={formData.gender} 
                onChange={handleChange} 
                options={['Male', 'Female', 'Either Male or Female']} 
              />
              <RadioGroup 
                label="Duration (days)" 
                name="duration" 
                value={formData.duration} 
                onChange={handleChange} 
                options={['Unknown', '0-1', '1-3', '>3']} 
              />
              <RadioGroup 
                label="Systolic BP (mmHg)" 
                name="bloodPressureSys" 
                value={formData.bloodPressureSys} 
                onChange={handleChange} 
                options={['Unknown', '<90', '>90']} 
              />
              <RadioGroup 
                label="Diastolic BP (mmHg)" 
                name="bloodPressureDia" 
                value={formData.bloodPressureDia} 
                onChange={handleChange} 
                options={['Unknown', '<60', '>60']} 
              />
              <RadioGroup 
                label="Heart Rate (bpm)" 
                name="heartRate" 
                value={formData.heartRate} 
                onChange={handleChange} 
                options={['Unknown', '<100', '>100']} 
              />
              <RadioGroup 
                label="Recent endoscopy" 
                name="recentEndoscopy" 
                value={formData.recentEndoscopy} 
                onChange={handleChange} 
                options={['Unknown', '<3 years', '>3 years']} 
              />
            </FormSection>

            <FormSection title="Signs & Symptoms">
              <CheckboxGroup 
                label="Hematochezia" 
                name="hematochezia" 
                value={formData.hematochezia} 
                onChange={handleMultiSelectChange} 
                options={['None', 'Small blood', 'Copious Blood clots']} 
              />
              <CheckboxGroup 
                label="Hematemesis" 
                name="hematemesis" 
                value={formData.hematemesis} 
                onChange={handleMultiSelectChange} 
                options={['None', 'Coffee grounds', 'Copious Blood clots']} 
              />
              <RadioGroup 
                label="Melena" 
                name="melena" 
                value={formData.melena} 
                onChange={handleChange} 
                options={['', 'Brown', 'Dark', 'Pitch Black']} 
              />
              <RadioGroup 
                label="Anemia" 
                name="anemia" 
                value={formData.anemia} 
                onChange={handleChange} 
                options={['Present', 'Absent']} 
              />
              <CheckboxGroup 
                label="Last Bowel Movement" 
                name="timeLastBowelMovement" 
                value={formData.timeLastBowelMovement} 
                onChange={handleMultiSelectChange} 
                options={['Brown', 'Black', 'Small blood', 'Red clots']} 
              />
              <CheckboxInput label="Syncope" name="syncope" checked={formData.syncope} onChange={handleChange} />
              <CheckboxInput label="Orthostasis" name="orthostasis" checked={formData.orthostasis} onChange={handleChange} />
              <RadioGroup 
                label="NG Lavage" 
                name="ngLavage" 
                value={formData.ngLavage} 
                onChange={handleChange} 
                options={['', 'None', 'Coffee grounds', 'Ongoing hemorrhage']} 
              />
              <CheckboxGroup 
                label="Rectal Exam" 
                name="rectalExam" 
                value={formData.rectalExam} 
                onChange={handleMultiSelectChange} 
                options={['Brown', 'Black', 'Small blood', 'Red clots']} 
              />
            </FormSection>
          </div>

          {/* Comorbidities & Medications */}
          <FormSection title="Comorbidities & Medications">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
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
              <RadioGroup 
                label="Hemoglobin count (g/dL)" 
                name="hemoglobinCount" 
                value={formData.hemoglobinCount} 
                onChange={handleChange} 
                options={['', '<8', '8-10', '>10']} 
              />
              <RadioGroup 
                label="Hemoglobin Drop (g/dL)" 
                name="hemoglobinDrop" 
                value={formData.hemoglobinDrop} 
                onChange={handleChange} 
                options={['', '<2', '>3']} 
              />
              <RadioGroup 
                label="Platelets (x10^3/µL)" 
                name="platelets" 
                value={formData.platelets} 
                onChange={handleChange} 
                options={['', '<100', '<150', '>150']} 
              />
              <RadioGroup 
                label="INR" 
                name="inr" 
                value={formData.inr} 
                onChange={handleChange} 
                options={['', '<2.5', '>2.5']} 
              />
              <RadioGroup 
                label="Baseline BUN/Cr Ratio" 
                name="baselineBunCrRatio" 
                value={formData.baselineBunCrRatio} 
                onChange={handleChange} 
                options={['', '<25', '>25']} 
              />
              <RadioGroup 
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

          {/* Enhanced Custom Variables Section */}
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
              <div className="space-y-6">
                {formData.customVariables.map((variable, index) => (
                  <div key={index} className="p-6 bg-gray-50 rounded-lg border border-gray-200">
                    <div className="flex items-center justify-between mb-4">
                      <h4 className="text-lg font-medium text-gray-800">Custom Variable {index + 1}</h4>
                      <button
                        type="button"
                        onClick={() => handleRemoveCustomVariable(index)}
                        className="px-3 py-1 bg-red-600 text-white text-sm font-medium rounded hover:bg-red-700 transition-all duration-200"
                      >
                        Remove
                      </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Variable Name
                        </label>
                        <input
                          type="text"
                          placeholder="e.g., Temperature, Blood Sugar, etc."
                          value={variable.name}
                          onChange={(e) => handleCustomVariableChange(index, 'name', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        />
                      </div>
                      
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Input Type
                        </label>
                        <select
                          value={variable.type || 'textinput'}
                          onChange={(e) => handleCustomVariableChange(index, 'type', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        >
                          <option value="textinput">Text Input</option>
                          <option value="multiselect">Multi Select</option>
                        </select>
                      </div>
                    </div>

                    {/* Options management for multiselect type */}
                    {variable.type === 'multiselect' && (
                      <div className="mb-4">
                        <div className="flex items-center justify-between mb-3">
                          <label className="block text-sm font-medium text-gray-700">
                            Options (All will be used as values)
                          </label>
                          <button
                            type="button"
                            onClick={() => handleAddCustomVariableOption(index)}
                            className="px-3 py-1 bg-green-600 text-white text-sm rounded hover:bg-green-700 transition-all duration-200"
                          >
                            + Add Option
                          </button>
                        </div>
                        
                        <div className="space-y-2">
                          {variable.options && variable.options.map((option, optionIndex) => (
                            <div key={optionIndex} className="flex items-center space-x-2">
                              <input
                                type="text"
                                value={option}
                                onChange={(e) => handleCustomVariableOptionChange(index, optionIndex, e.target.value)}
                                placeholder={`Option ${optionIndex + 1}`}
                                className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                              />
                              <button
                                type="button"
                                onClick={() => handleRemoveCustomVariableOption(index, optionIndex)}
                                className="px-2 py-1 bg-red-500 text-white text-sm rounded hover:bg-red-600 transition-all duration-200"
                                disabled={variable.options.length <= 1}
                              >
                                Remove
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Value input based on type */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        {variable.type === 'textinput' ? 'Value' : 'Options Preview'}
                      </label>
                      
                      {variable.type === 'textinput' && (
                        <input
                          type="text"
                          placeholder="Enter value"
                          value={variable.value}
                          onChange={(e) => handleCustomVariableChange(index, 'value', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        />
                      )}
                      
                      {variable.type === 'multiselect' && variable.options && (
                        <CustomVariableMultiSelectInput
                          options={variable.options}
                          value={variable.value}
                          onChange={(selectedOptions) => handleCustomVariableMultiSelectChange(index, selectedOptions)}
                        />
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
            
            <div className="mt-6">
              <label htmlFor="comments" className="block text-lg font-medium text-gray-700 mb-2">
                Additional Comments
              </label>
              <textarea
                id="comments"
                name="comments"
                rows="3"
                value={formData.comments}
                onChange={handleTextChange}
                placeholder="Any additional comments or notes about your decision-making process"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-none"
              ></textarea>
            </div>
          </FormSection>

          <div className="bg-white p-6 rounded-lg border border-gray-200">
            <div className="mb-4">
              <h3 className="text-xl font-medium text-gray-900">Your Contact Information</h3>
            </div>
            <div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                <TextInput label="Name" name="name" type="text" value={formData.name} onChange={handleTextChange} />
                <TextInput label="Email" name="email" type="email" value={formData.email} onChange={handleTextChange} />
                <TextInput label="Tel" name="tel" type="tel" value={formData.tel} onChange={handleTextChange} />
                <TextInput label="NPI" name="npi" type="text" value={formData.npi} onChange={handleTextChange} />
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row justify-center mt-8 space-y-4 sm:space-y-0 sm:space-x-4">
            <button
              type="button"
              onClick={handlePreviewCombinations}
              className="px-6 py-3 bg-blue-600 text-white font-medium rounded-lg shadow hover:bg-blue-700 focus:ring-2 focus:ring-blue-500 transition-all duration-200"
            >
              Preview Combinations ({combinationPreview ? combinationPreview.count : '?'})
            </button>
            <button
              type="button"
              onClick={handleTabulateData}
              className="px-6 py-3 bg-gray-600 text-white font-medium rounded-lg shadow hover:bg-gray-700 focus:ring-2 focus:ring-gray-500 transition-all duration-200"
            >
              Tabulate Data for Export
            </button>
            <button
              type="submit"
              className={`px-6 py-3 font-medium rounded-lg shadow focus:ring-2 transition-all duration-200 ${
                isSubmitting 
                  ? 'bg-gray-400 text-white cursor-not-allowed' 
                  : 'bg-green-600 text-white hover:bg-green-700 focus:ring-green-500'
              }`}
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Submitting...' : `Submit ${combinationPreview ? combinationPreview.count : 'All'} Combinations`}
            </button>
          </div>
        </form>

        {/* Display submission status */}
        {submitStatus && (
          <div className={`p-4 rounded-lg border ${
            submitStatus.type === 'success' 
              ? 'bg-green-50 border-green-200' 
              : submitStatus.type === 'warning'
              ? 'bg-yellow-50 border-yellow-200'
              : 'bg-red-50 border-red-200'
          }`}>
            <div className="flex items-center space-x-3">
              {submitStatus.type === 'success' ? (
                <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              ) : submitStatus.type === 'warning' ? (
                <svg className="w-6 h-6 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
                </svg>
              ) : (
                <svg className="w-6 h-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              )}
              <span className={`text-lg font-medium ${
                submitStatus.type === 'success' 
                  ? 'text-green-800' 
                  : submitStatus.type === 'warning'
                  ? 'text-yellow-800'
                  : 'text-red-800'
              }`}>
                {submitStatus.message}
              </span>
            </div>
          </div>
        )}

        {/* Display tabulated data here */}
        {dataToExport && (
          <div className="bg-white p-6 rounded-lg border border-gray-200">
            <div className="mb-4">
              <h2 className="text-xl font-medium text-gray-900 text-center">
                Tabulated Data for Export
              </h2>
            </div>
            <div>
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
          <div className="bg-white p-6 rounded-lg border border-gray-200">
            <div className="mb-4">
              <h2 className="text-xl font-medium text-gray-900 text-center">
                Combination Preview
              </h2>
            </div>
            <div>
              <div className="text-center mb-6">
                <p className="text-lg text-gray-700 mb-2">
                  Showing a preview of up to 1000 combinations generated from your input.
                </p>
                <p className="text-xl font-medium text-blue-700 bg-blue-50 px-4 py-2 rounded-full inline-block">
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
                        Age
                      </th>
                      <th scope="col" className="px-6 py-4 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
                        Gender
                      </th>
                      <th scope="col" className="px-6 py-4 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
                        Duration (Days)
                      </th>
                      <th scope="col" className="px-6 py-4 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
                        Case Description
                      </th>
                      {/* Add custom variable columns dynamically */}
                      {formData.customVariables.map((customVar, index) => (
                        customVar.name && (
                          <th key={`custom-${index}`} scope="col" className="px-6 py-4 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
                            {customVar.name}
                          </th>
                        )
                      ))}
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-100">
                    {combinationPreview.preview.map((comb, index) => (
                      // const generatedParagraph = generateParagraph(comb, {
                      //   style: 'clinical',
                      //   includeIndex: false
                      // });
                      <tr key={index} className="hover:bg-blue-50 transition-colors duration-150">
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-blue-600">{index + 1}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">{comb.scenario || 'No selection'}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{comb.hematochezia || 'No selection'}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{comb.hematemesis || 'No selection'}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{comb.age || 'No selection'}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{comb.gender || 'No selection'}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{comb.duration || 'No selection'}</td>
                        {/* <td className="px-6 py-4 text-sm text-gray-900">
                          {generatedParagraph}
                        </td> */}
                        {/* Display custom variable values dynamically */}
                        {formData.customVariables.map((customVar, varIndex) => (
                          customVar.name && (
                            <td key={`custom-val-${varIndex}`} className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                              {comb[customVar.name] || 'No selection'}
                            </td>
                          )
                        ))}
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