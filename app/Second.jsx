// Every button under the podium has one shape. Only the colour and the size of the first one set it apart.
export const Second = ({ icon: Icon, go, children }) => (
  <button type="button" className="btn cream" onClick={go}>
    <Icon />
    {children}
  </button>
);
