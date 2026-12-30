import { NavIcon, TopNav, TopNavHeading, Icon } from "@astryxdesign/core";


export function NavBar() {
  return(
    <TopNav
      label="Filedrop"
      heading={
        <TopNavHeading
          heading="Filedrop"
          logo={
            <NavIcon
              icon={
                <Icon
                  icon="upload"
                />
              }
            />
        
          }
        />
      }
    />
  );
}