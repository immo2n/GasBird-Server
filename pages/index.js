import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import Head from "next/head";
import { isAuthenticated, getUserFromRequest } from "../lib/auth";
import Link from "next/link";

export default function Dashboard({ user, isAuth }) {
  const router = useRouter();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [totalRecords, setTotalRecords] = useState(0);
  const [lastUpdate, setLastUpdate] = useState("Loading...");
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (!isAuth) {
      router.push("/login");
      return;
    }

    loadLatestData();
    // Auto-refresh every 30 seconds
    const interval = setInterval(loadLatestData, 30000);

    return () => clearInterval(interval);
  }, [isAuth, router]);

  const loadLatestData = async () => {
    try {
      const response = await fetch("/api/dashboard/latest");
      const result = await response.json();

      if (result.success) {
        setData(result.data);
        setTotalRecords(result.totalRecords);

        if (result.data) {
          setLastUpdate(new Date(result.data.received_at).toLocaleString());
        } else {
          setLastUpdate("No data");
        }
      }
    } catch (error) {
      console.error("Error loading data:", error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const refreshData = () => {
    setRefreshing(true);
    loadLatestData();
  };

  const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/login");
    } catch (error) {
      console.error("Logout error:", error);
    }
  };

  if (!isAuth) {
    return <div>Redirecting...</div>;
  }

  return (
    <>
      <Head>
        <title>GasBird Server - Dashboard</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link
          href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css"
          rel="stylesheet"
        />
        <link
          href="https://cdn.jsdelivr.net/npm/bootstrap-icons@1.10.0/font/bootstrap-icons.css"
          rel="stylesheet"
        />
      </Head>

      <div>
        {/* Navigation */}
        <nav className="navbar navbar-expand-lg navbar-dark bg-primary">
          <div className="container-fluid">
            <Link href="/" className="navbar-brand">
              <i className="bi bi-cloud-fog2"></i>
              GasBird Server
            </Link>

            <div className="navbar-nav ms-auto">
              <span className="navbar-text me-3">
                <i className="bi bi-person-circle"></i>
                Welcome, {user?.username || "User"}
              </span>
              <button className="btn btn-outline-light" onClick={handleLogout}>
                <i className="bi bi-box-arrow-right"></i>
                Logout
              </button>
            </div>
          </div>
        </nav>

        <div className="container-fluid mt-4">
          <div className="row">
            {/* Status Cards */}
            <div className="col-md-3 mb-4">
              <div className="card border-start border-success border-4 h-100">
                <div className="card-body">
                  <div className="d-flex justify-content-between">
                    <div>
                      <h6 className="card-title text-muted">Server Status</h6>
                      <h4 className="text-success mb-0">
                        <i className="bi bi-check-circle-fill"></i>
                        Online
                      </h4>
                    </div>
                    <div className="align-self-center">
                      <i
                        className="bi bi-server text-success"
                        style={{ fontSize: "2rem" }}
                      ></i>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="col-md-3 mb-4">
              <div className="card h-100">
                <div className="card-body">
                  <div className="d-flex justify-content-between">
                    <div>
                      <h6 className="card-title text-muted">Last Update</h6>
                      <h6 className="mb-0">
                        <i className="bi bi-clock"></i>
                        {lastUpdate}
                      </h6>
                    </div>
                    <div className="align-self-center">
                      <i
                        className="bi bi-clock-history text-info"
                        style={{ fontSize: "2rem" }}
                      ></i>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="col-md-3 mb-4">
              <div className="card h-100">
                <div className="card-body">
                  <div className="d-flex justify-content-between">
                    <div>
                      <h6 className="card-title text-muted">Total Records</h6>
                      <h4 className="mb-0">
                        <i className="bi bi-database"></i>
                        {totalRecords.toLocaleString()}
                      </h4>
                    </div>
                    <div className="align-self-center">
                      <i
                        className="bi bi-bar-chart text-primary"
                        style={{ fontSize: "2rem" }}
                      ></i>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="col-md-3 mb-4">
              <div className="card h-100">
                <div className="card-body text-center">
                  <button
                    className="btn btn-outline-primary"
                    onClick={refreshData}
                    disabled={refreshing}
                  >
                    <i
                      className={`bi bi-arrow-clockwise ${refreshing ? "spin" : ""}`}
                    ></i>
                    {refreshing ? "Refreshing..." : "Refresh Data"}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Latest Data */}
          <div className="row">
            <div className="col-12">
              <div className="card">
                <div className="card-header">
                  <h5 className="mb-0">
                    <i className="bi bi-activity"></i>
                    Latest Received Data
                  </h5>
                </div>
                <div className="card-body">
                  {loading ? (
                    <div className="text-center py-5">
                      <div
                        className="spinner-border text-primary"
                        role="status"
                      >
                        <span className="visually-hidden">Loading...</span>
                      </div>
                      <p className="mt-2">Loading latest data...</p>
                    </div>
                  ) : !data ? (
                    <div className="text-center py-5">
                      <i
                        className="bi bi-inbox text-muted"
                        style={{ fontSize: "3rem" }}
                      ></i>
                      <h5 className="text-muted mt-3">No Data Received Yet</h5>
                      <p className="text-muted">
                        Waiting for IoT devices to send data...
                      </p>
                    </div>
                  ) : (
                    <div>
                      <div className="row mb-3">
                        <div className="col-md-6">
                          <small className="text-muted">
                            <i className="bi bi-calendar"></i>
                            Received:{" "}
                            {new Date(data.received_at).toLocaleString()}
                          </small>
                        </div>
                        <div className="col-md-6 text-end">
                          <small className="text-muted">
                            <i className="bi bi-geo-alt"></i>
                            IP: {data.client_ip}
                          </small>
                        </div>
                      </div>

                      <div
                        className="bg-light p-3 rounded"
                        style={{
                          fontFamily: "monospace",
                          fontSize: "0.9em",
                          maxHeight: "400px",
                          overflowY: "auto",
                        }}
                      >
                        <pre className="mb-0">
                          {JSON.stringify(data.device_data, null, 2)}
                        </pre>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <style jsx>{`
        .spin {
          animation: spin 1s linear infinite;
        }

        @keyframes spin {
          0% {
            transform: rotate(0deg);
          }
          100% {
            transform: rotate(360deg);
          }
        }
      `}</style>
    </>
  );
}

export async function getServerSideProps({ req, res }) {
  const isAuth = isAuthenticated(req, res);

  if (!isAuth) {
    return {
      redirect: {
        destination: "/login",
        permanent: false,
      },
    };
  }

  const user = getUserFromRequest(req, res);

  return {
    props: {
      user,
      isAuth,
    },
  };
}
