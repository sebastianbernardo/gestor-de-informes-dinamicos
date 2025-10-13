// src/pages/Gestor-De-Scripts.jsx

import React, { useState, useEffect } from 'react';
import './Gestor-De-Scripts.css';

const API_URL = 'http://localhost:5000/api/informes';

function GestorDeScripts() {
  const [savedReports, setSavedReports] = useState([]);
  const [currentReport, setCurrentReport] = useState(null);
  const [reportName, setReportName] = useState('');
  const [fields, setFields] = useState([]);
  const [script, setScript] = useState('');

  useEffect(() => {
    fetch(API_URL)
      .then(response => response.json())
      .then(data => setSavedReports(data))
      .catch(error => console.error("Error al cargar informes:", error));
  }, []);

  function parseFieldsFromSQL(sql) {
    if (!sql) return [];
  
    const fields = new Map();
    const preCleanSQL = sql.replace(/\/\*[\s\S]*?\*\/|--.*$/gm, '');
    const cleanSQL = preCleanSQL.replace(/\n/g, ' ').replace(/\s+/g, ' ');
  
    const paramRegex = /([:@])([a-zA-Z0-9_]+)/g;
    let match;
    while ((match = paramRegex.exec(cleanSQL)) !== null) {
      const key = match[2];
      if (!fields.has(key)) {
        fields.set(key, {
          column: match[0], operator: 'PARAM', value: '',
        });
      }
    }
  
    const clauseRegex = /\b(ON|WHERE|HAVING)\b([\s\S]*?)(?=\bJOIN\b|\bLEFT JOIN\b|\bRIGHT JOIN\b|\bGROUP BY\b|\bORDER BY\b|\bLIMIT\b|$)/gi;
    const conditionParser = /([\w.`"]+)\s*(IS\s+NOT\s+NULL|IS\s+NULL|LIKE|=|<>|!=|>|<|>=|<=|IN|BETWEEN)\s*('[^']*'|"[^"]*"|\([\s\S]*?\)|[\w\d.-]+)?/gi;
  
    while ((match = clauseRegex.exec(cleanSQL)) !== null) {
      const conditionsString = match[2];
      const conditions = conditionsString.split(/\s+AND\s+/i);
  
      conditions.forEach(condition => {
        conditionParser.lastIndex = 0; 
        const condMatch = conditionParser.exec(condition.trim());

        if (condMatch) {
          const column = condMatch[1].replace(/[`"]/g, '').trim();
          const operator = condMatch[2].toUpperCase().replace(/\s+/g, ' ');
          let value = (condMatch[3] || '').trim();
  
          if (operator === 'IS NULL' || operator === 'IS NOT NULL') {
            value = '';
          } else {
            const isColumnComparison = /^\w+\.\w+$/.test(value);
            if (isColumnComparison || value === '') return; 
            value = value.replace(/^\s*\(\s*|\s*\)\s*$/g, '').replace(/^['"`]|['"`]$/g, '');
          }
  
          const key = `${column}-${operator}`;
          if (!fields.has(key)) {
            fields.set(key, { column, operator, value });
          }
        }
      });
    }
  
    return Array.from(fields.values()).map(f => ({
      ...f, label: "", type: f.operator === 'PARAM' ? 'PARAM' : 'CONDITION',
    }));
  }

  useEffect(() => {
    const detectedFields = parseFieldsFromSQL(script);
    setFields(detectedFields);
  }, [script]);

  const handleSaveReport = () => {
    if (!reportName) {
      alert('Por favor, dale un nombre a tu informe.');
      return;
    }
    const reportData = { name: reportName, fields: fields, script: script };
    const isEditing = currentReport && currentReport.id;
    const url = isEditing ? `${API_URL}/${currentReport.id}` : API_URL;
    const method = isEditing ? 'PUT' : 'POST';

    fetch(url, {
      method: method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(reportData),
    })
    .then(response => response.json())
    .then(savedReport => {
      if (isEditing) {
        setSavedReports(savedReports.map(r => r.id === savedReport.id ? savedReport : r));
      } else {
        setSavedReports([...savedReports, savedReport]);
      }
      resetForm();
    })
    .catch(error => console.error("Error al guardar el informe:", error));
  };
  
  const handleDeleteReport = (reportId) => {
    fetch(`${API_URL}/${reportId}`, { method: 'DELETE' })
    .then(response => {
      if (response.ok) {
        setSavedReports(savedReports.filter(report => report.id !== reportId));
      }
    })
    .catch(error => console.error("Error al eliminar el informe:", error));
  };
  
  const handleEditReport = (reportId) => {
    const reportToEdit = savedReports.find(r => r.id === reportId);
    if (reportToEdit) {
      setCurrentReport(reportToEdit);
      setReportName(reportToEdit.name);
      setFields(reportToEdit.fields);
      setScript(reportToEdit.script || '');
    }
  };

  const resetForm = () => {
    setCurrentReport(null);
    setScript('');
    setFields([]);
    setReportName('');
  };

  const openQueryBuilder = () => {
    setCurrentReport({}); 
    setReportName('');
    setFields([]);
    setScript('');
  };

  const handleFieldLabelChange = (index, value) => {
    const newFields = [...fields];
    newFields[index].label = value;
    setFields(newFields);
  };

  const handleFieldValueChange = (index, value) => {
    const newFields = [...fields];
    newFields[index].value = value;
    setFields(newFields);
  };

  return (
    <div className="main-container">
      <div id="sidebar">
        <h2>Informes</h2>
        <ul id="report-list">
          {savedReports.map(report => (
            <li key={report.id}>
              <span>{report.name}</span>
              <div className="report-actions">
                <button className="edit-btn" onClick={() => handleEditReport(report.id)}>✏️</button>
                <button className="delete-btn" onClick={() => handleDeleteReport(report.id)}>🗑️</button>
              </div>
            </li>
          ))}
        </ul>
        <div className="sidebar-buttons">
          <button id="add-report-button" onClick={openQueryBuilder}>Agregar Informe</button>
        </div>
      </div>
      <div id="main-content">
        {currentReport && (
          <div className="query-builder">
            <textarea
              value={script}
              onChange={e => setScript(e.target.value)}
              placeholder="Pega aquí tu script SQL..."
              style={{ width: "100%", minHeight: "120px", marginBottom: "15px", fontFamily: "monospace", fontSize: "15px", borderRadius: "5px", border: "1px solid #ccc", padding: "10px" }}
            />
            <div id="fields-container">
              {fields.length > 0 && <h4>Campos detectados:</h4>}
              {fields.map((field, index) => (
                <div className="field-row" key={index}>
                  <span className="field-number">{index + 1}</span>
                  <input type="text" className="column-name" value={field.column} disabled />
                  <span className="equals">{field.operator}</span>
                  <input
                    type="text"
                    className="value"
                    value={field.value || ''}
                    onChange={e => handleFieldValueChange(index, e.target.value)}
                    style={{ width: "80px" }}
                    disabled={field.operator === 'IS NULL' || field.operator === 'IS NOT NULL'}
                  />
                  <input type="text" className="label-name" placeholder="Etiqueta (opcional)" value={field.label || ''} onChange={e => handleFieldLabelChange(index, e.target.value)} />
                </div>
              ))}
            </div>
            <div className="footer-actions">
              <input type="text" id="report-name" placeholder="Nombre del Informe" value={reportName} onChange={(e) => setReportName(e.target.value)} />
              <button id="save-button" onClick={handleSaveReport}>Guardar</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default GestorDeScripts;