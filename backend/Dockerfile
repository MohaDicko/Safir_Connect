FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src

COPY Directory.Build.props ./
COPY src/Safir.BuildingBlocks/Safir.BuildingBlocks.csproj src/Safir.BuildingBlocks/
COPY src/Safir.Modules.Identity/Safir.Modules.Identity.csproj src/Safir.Modules.Identity/
COPY src/Safir.Modules.Commerce/Safir.Modules.Commerce.csproj src/Safir.Modules.Commerce/
COPY src/Safir.Modules.Transport/Safir.Modules.Transport.csproj src/Safir.Modules.Transport/
COPY src/Safir.Modules.Integrations/Safir.Modules.Integrations.csproj src/Safir.Modules.Integrations/
COPY src/Safir.Api/Safir.Api.csproj src/Safir.Api/

RUN dotnet restore src/Safir.Api/Safir.Api.csproj

COPY src/ src/
RUN dotnet publish src/Safir.Api/Safir.Api.csproj -c Release -o /app/publish --no-restore

FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS runtime
WORKDIR /app
EXPOSE 8080
ENV ASPNETCORE_URLS=http://+:8080

COPY --from=build /app/publish .
ENTRYPOINT ["dotnet", "Safir.Api.dll"]
