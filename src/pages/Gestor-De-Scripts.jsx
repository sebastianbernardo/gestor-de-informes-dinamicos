// src/pages/Gestor-De-Scripts.jsx

import React, { useState, useEffect } from 'react';
import './Gestor-De-Scripts.css';

function GestorDeScripts() {
  const [savedReports, setSavedReports] = useState([]);
  const [currentReport, setCurrentReport] = useState(null);
  const [reportName, setReportName] = useState('');
  const [fields, setFields] = useState([]);
  const [script, setScript] = useState('');

  // Detecta campos automáticamente al cambiar el script
  useEffect(() => {
    const detectedFields = parseFieldsFromSQL(script);
    setFields(detectedFields);
  }, [script]);

  // Parser simple para extraer campos del WHERE
  function parseFieldsFromSQL(sql) {
    // Busca el bloque WHERE (soporta saltos de línea y mayúsculas/minúsculas)
    const whereMatch = sql.match(/where\s+([\s\S]+?)(group by|order by|limit|$)/i);
    if (!whereMatch) return [];
    // Divide por AND/OR (soporta saltos de línea)
    const conditions = whereMatch[1].split(/\band\b|\bor\b/gi);
    return conditions
      .map((cond) => {
        // Busca columna y operador (=, <, >, <=, >=, LIKE, IN, <>, !=, etc.)
        const match = cond.match(/([a-zA-Z0-9_\.`"]+)\s*(=|<|>|<=|>=|<>|!=|like|in)\s*/i);
        return match ? { column: match[1].replace(/[`"]/g, '').trim(), label: "" } : null;
      })
      .filter(Boolean);
  }

  const handleSaveReport = () => {
    if (!reportName) {
      alert('Por favor, dale un nombre a tu informe.');
      return;
    }
    const newReport = {
      id: currentReport ? currentReport.id : Date.now(),
      name: reportName,
      fields: fields,
      script: script,
    };
    let updatedReports;
    if (currentReport && savedReports.some(r => r.id === newReport.id)) {
      updatedReports = savedReports.map(r => r.id === newReport.id ? newReport : r);
    } else {
      updatedReports = [...savedReports, newReport];
    }
    setSavedReports(updatedReports);
    setCurrentReport(null);
    setScript('');
    setFields([]);
    setReportName('');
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

  const handleDeleteReport = (reportId) => {
    setSavedReports(savedReports.filter(report => report.id !== reportId));
  };

  const openQueryBuilder = () => {
    setCurrentReport({});
    setReportName('');
    setFields([]);
    setScript('');
  };

  // Permite editar el label de cada campo detectado
  const handleFieldLabelChange = (index, value) => {
    const newFields = [...fields];
    newFields[index].label = value;
    setFields(newFields);
  };

  // RENDERIZADO: Esto es lo que se mostrará en la pantalla.
  return (
    <div className="main-container"> {/* Usamos un div contenedor */}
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
        {currentReport && ( // Solo muestra el constructor si estamos creando/editando un informe
          <div className="query-builder">
            <textarea
              value={script}
              onChange={e => setScript(e.target.value)}
              placeholder="Pega aquí tu script SQL..."
              style={{
                width: "100%",
                minHeight: "120px",
                marginBottom: "15px",
                fontFamily: "monospace",
                fontSize: "15px",
                borderRadius: "5px",
                border: "1px solid #ccc",
                padding: "10px"
              }}
            />
            <div id="fields-container">
              {fields.length > 0 && <h4>Campos detectados en WHERE:</h4>}
              {fields.map((field, index) => (
                <div className="field-row" key={index}>
                  <span className="field-number">{index + 1}</span>
                  <input
                    type="text"
                    className="column-name"
                    value={field.column}
                    disabled
                  />
                  <span className="equals">=</span>
                  <input
                    type="text"
                    className="label-name"
                    placeholder="Etiqueta (opcional)"
                    value={field.label}
                    onChange={e => handleFieldLabelChange(index, e.target.value)}
                  />
                </div>
              ))}
            </div>
            <div className="footer-actions">
              <input
                type="text"
                id="report-name"
                placeholder="Nombre del Informe"
                value={reportName}
                onChange={(e) => setReportName(e.target.value)}
              />
              <button id="save-button" onClick={handleSaveReport}>Guardar</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default GestorDeScripts;