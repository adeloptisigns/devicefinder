import { useEffect, useState } from "react";

const API_URL = "https://graphql-gateway.optisigns.com/graphql";
const API_KEY = import.meta.env.VITE_OPTISIGNS_API_KEY;


export default function App() {
  const [filters, setFilters] = useState({
    localAppVersion: "",
    os: "",
    osVersion: "",
    manufacturer: "",
    model: "",
  });
  const [devices, setDevices] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [theme, setTheme] = useState(
    window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"
  );

  useEffect(() => {
    document.body.setAttribute("data-theme", theme);
  }, [theme]);

  const handleChange = (e) => {
    setFilters({ ...filters, [e.target.name]: e.target.value });
  };

  const searchDevices = async () => {
    setLoading(true);
    setError("");

    try {
      let allDevices = [];
      let hasNextPage = true;
      let afterCursor = null;

      while (hasNextPage) {
        const afterPart = afterCursor ? `, after: "${afterCursor}"` : "";
        const query = `
          query {
            devices(query: {}, first: 100${afterPart}) {
              page {
                edges {
                  cursor
                  node {
                    _id
                    deviceName
                    localAppVersion
                    os
                    osVersion
                    manufacturer
                    model
                  }
                }
                pageInfo {
                  hasNextPage
                  endCursor
                }
              }
            }
          }
        `;

        const res = await fetch(API_URL, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${API_KEY}`,
          },
          body: JSON.stringify({ query }),
        });

        const data = await res.json();

        if (data.errors) {
          throw new Error(data.errors[0].message);
        }

        const pageEdges = data.data?.devices?.page?.edges || [];
        const pageInfo = data.data?.devices?.page?.pageInfo;

        allDevices.push(...pageEdges.map((e) => e.node));

        hasNextPage = pageInfo?.hasNextPage;
        afterCursor = pageInfo?.endCursor;
      }

      // Client-side filtering
      const filtered = allDevices.filter((d) => {
        return (
          (!filters.localAppVersion ||
            (d.localAppVersion || "")
              .toLowerCase()
              .includes(filters.localAppVersion.toLowerCase())) &&
          (!filters.os ||
            (d.os || "").toLowerCase().includes(filters.os.toLowerCase())) &&
          (!filters.osVersion ||
            (d.osVersion || "")
              .toLowerCase()
              .includes(filters.osVersion.toLowerCase())) &&
          (!filters.manufacturer ||
            (d.manufacturer || "")
              .toLowerCase()
              .includes(filters.manufacturer.toLowerCase())) &&
          (!filters.model ||
            (d.model || "")
              .toLowerCase()
              .includes(filters.model.toLowerCase()))
        );
      });

      setDevices(filtered);
    } catch (err) {
      console.error("Fetch error:", err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="app">
      <header className="header">
        <h1>Device Finder</h1>
        {/* <button
          className="theme-toggle"
          onClick={() => setTheme(theme === "light" ? "dark" : "light")}
        >
          {theme === "light" ? "🌙" : "☀️"}
        </button> */}
      </header>

      <main className="main">
        <section className="card">
          <h2>Search Devices</h2>
          <div className="form-grid">
            {Object.keys(filters).map((key) => (
              <input
                key={key}
                name={key}
                value={filters[key]}
                onChange={handleChange}
                placeholder={key}
              />
            ))}
          </div>
          <button onClick={searchDevices} disabled={loading}>
            {loading ? "Searching..." : "Search Devices"}
          </button>
          {error && <p className="error">⚠️ {error}</p>}
        </section>

        <section className="card table-section">
          <h2>Results</h2>
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Device Name</th>
                  <th>Local App Version</th>
                  <th>OS</th>
                  <th>OS Version</th>
                  <th>Manufacturer</th>
                  <th>Model</th>
                </tr>
              </thead>
              <tbody>
                {devices.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="no-results">
                      No matching devices found
                    </td>
                  </tr>
                ) : (
                  devices.map((d) => (
                    <tr key={d._id}>
                      <td>{d.deviceName}</td>
                      <td>{d.localAppVersion}</td>
                      <td>{d.os}</td>
                      <td>{d.osVersion}</td>
                      <td>{d.manufacturer}</td>
                      <td>{d.model}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </div>
  );
}
