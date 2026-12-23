import React, { createContext, useContext, useState } from 'react';

// A link to a place inside the site (/#living, from a room page) goes straight
// there; the splash is for people arriving at the front door
const deepLink = () => window.location.hash.replace(/^#\/?/, '').length > 0;

const LoadingContext = createContext();

export const LoadingProvider = ({ children }) => {
  const [isLoading, setIsLoading] = useState(() => !deepLink());

  return (
    <LoadingContext.Provider value={{ isLoading, setIsLoading }}>
      {children}
    </LoadingContext.Provider>
  );
};

export const useLoading = () => useContext(LoadingContext);